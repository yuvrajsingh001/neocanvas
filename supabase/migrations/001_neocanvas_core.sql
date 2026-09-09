-- neoCanvas core: auth profiles, credits, AI jobs, IAP
-- Run in Supabase → SQL Editor → New query → Run
-- Assumes Supabase Auth (auth.users). Profile id = auth.uid().

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text unique,
  display_name text,
  credits integer not null default 0 check (credits >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.credit_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  delta integer not null,
  reason text not null,
  meta jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_credit_ledger_user_created
  on public.credit_ledger (user_id, created_at desc);

create table if not exists public.ai_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  prompt text not null,
  source_url text,
  status text not null check (status in ('queued', 'running', 'completed', 'failed')),
  provider text not null default 'fal',
  provider_job_id text,
  result_url text,
  thumbnail_url text,
  media_type text check (media_type is null or media_type in ('image', 'video')),
  error text,
  credits_charged integer not null default 0 check (credits_charged >= 0),
  kind text,
  model_id text,
  options jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_ai_jobs_user_created
  on public.ai_jobs (user_id, created_at desc);
create index if not exists idx_ai_jobs_status
  on public.ai_jobs (status);

-- Idempotent IAP / Play / App Store grants
create table if not exists public.iap_receipts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  platform text not null check (platform in ('ios', 'android', 'dev')),
  product_id text not null,
  transaction_id text not null,
  credits_granted integer not null check (credits_granted >= 0),
  raw jsonb,
  created_at timestamptz not null default now(),
  unique (platform, transaction_id)
);

create index if not exists idx_iap_receipts_user
  on public.iap_receipts (user_id, created_at desc);

-- Optional: neoCanvas+ / Pro later (Phase 2)
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  plan text not null,
  product_id text,
  status text not null,
  platform text,
  transaction_id text,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_subscriptions_user_status
  on public.subscriptions (user_id, status);

-- ---------------------------------------------------------------------------
-- Auto-create profile + welcome credits on signup
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  welcome integer := 15; -- matches backend WELCOME_CREDITS for frame soft-launch
begin
  insert into public.profiles (id, email, display_name, credits)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    welcome
  );

  insert into public.credit_ledger (user_id, delta, reason, meta)
  values (new.id, welcome, 'welcome_bonus', jsonb_build_object('source', 'signup'));

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Server-only RPCs (Azure Function uses service_role key)
-- ---------------------------------------------------------------------------

-- Charge credits atomically. Returns new balance or raises if insufficient.
create or replace function public.charge_credits(
  p_user_id uuid,
  p_credits integer,
  p_job_id uuid,
  p_kind text default null
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  new_balance integer;
begin
  if p_credits is null or p_credits <= 0 then
    raise exception 'credits must be positive';
  end if;

  update public.profiles
  set credits = credits - p_credits,
      updated_at = now()
  where id = p_user_id
    and credits >= p_credits
  returning credits into new_balance;

  if new_balance is null then
    raise exception 'insufficient_credits' using errcode = 'P0001';
  end if;

  insert into public.credit_ledger (user_id, delta, reason, meta)
  values (
    p_user_id,
    -p_credits,
    'ai_job',
    jsonb_build_object('jobId', p_job_id, 'kind', p_kind)
  );

  return new_balance;
end;
$$;

create or replace function public.refund_credits(
  p_user_id uuid,
  p_credits integer,
  p_job_id uuid
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  new_balance integer;
begin
  if p_credits is null or p_credits <= 0 then
    raise exception 'credits must be positive';
  end if;

  update public.profiles
  set credits = credits + p_credits,
      updated_at = now()
  where id = p_user_id
  returning credits into new_balance;

  if new_balance is null then
    raise exception 'user_not_found';
  end if;

  insert into public.credit_ledger (user_id, delta, reason, meta)
  values (
    p_user_id,
    p_credits,
    'ai_refund',
    jsonb_build_object('jobId', p_job_id)
  );

  return new_balance;
end;
$$;

-- Grant pack credits after IAP verify (Function). Idempotent on platform+transaction_id.
-- Note: RETURNS TABLE (credits, ...) creates PL/pgSQL vars that shadow profiles.credits —
-- always qualify table columns (profiles.credits) and assign OUT vars after INTO locals.
create or replace function public.grant_iap_credits(
  p_user_id uuid,
  p_platform text,
  p_product_id text,
  p_transaction_id text,
  p_credits integer,
  p_raw jsonb default null
)
returns table (credits integer, granted integer, duplicate boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  new_balance integer;
begin
  if exists (
    select 1 from public.iap_receipts r
    where r.platform = p_platform and r.transaction_id = p_transaction_id
  ) then
    select p.credits into new_balance
    from public.profiles p where p.id = p_user_id;
    credits := new_balance;
    granted := 0;
    duplicate := true;
    return next;
    return;
  end if;

  insert into public.iap_receipts (user_id, platform, product_id, transaction_id, credits_granted, raw)
  values (p_user_id, p_platform, p_product_id, p_transaction_id, p_credits, p_raw);

  update public.profiles
  set credits = profiles.credits + p_credits,
      updated_at = now()
  where id = p_user_id
  returning profiles.credits into new_balance;

  insert into public.credit_ledger (user_id, delta, reason, meta)
  values (
    p_user_id,
    p_credits,
    'iap_grant',
    jsonb_build_object(
      'platform', p_platform,
      'productId', p_product_id,
      'transactionId', p_transaction_id
    )
  );

  credits := new_balance;
  granted := p_credits;
  duplicate := false;
  return next;
end;
$$;

-- ---------------------------------------------------------------------------
-- RLS: users read own data; writes only via service_role / security definer RPCs
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.credit_ledger enable row level security;
alter table public.ai_jobs enable row level security;
alter table public.iap_receipts enable row level security;
alter table public.subscriptions enable row level security;

-- Profiles
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (id = auth.uid());

drop policy if exists "profiles_update_own_name" on public.profiles;
create policy "profiles_update_own_name"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());
-- Note: clients should not update credits via this policy in app code;
-- prefer RPC-only. Optionally lock credits column with a trigger.

-- Ledger / jobs / iap: read own
drop policy if exists "ledger_select_own" on public.credit_ledger;
create policy "ledger_select_own"
  on public.credit_ledger for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "ai_jobs_select_own" on public.ai_jobs;
create policy "ai_jobs_select_own"
  on public.ai_jobs for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "iap_select_own" on public.iap_receipts;
create policy "iap_select_own"
  on public.iap_receipts for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "subscriptions_select_own" on public.subscriptions;
create policy "subscriptions_select_own"
  on public.subscriptions for select
  to authenticated
  using (user_id = auth.uid());

-- No insert/update/delete policies for authenticated on ledger/jobs/iap:
-- Azure Function uses service_role (bypasses RLS) or calls security definer RPCs.

-- Prevent clients from changing credits via profile update
create or replace function public.protect_profile_credits()
returns trigger
language plpgsql
as $$
begin
  if new.credits is distinct from old.credits then
    if auth.role() <> 'service_role' then
      raise exception 'credits are server-managed';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_credits on public.profiles;
create trigger trg_protect_profile_credits
  before update on public.profiles
  for each row execute function public.protect_profile_credits();

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated, service_role;
grant select on public.profiles to authenticated;
grant select on public.credit_ledger to authenticated;
grant select on public.ai_jobs to authenticated;
grant select on public.iap_receipts to authenticated;
grant select on public.subscriptions to authenticated;

-- RPCs: callable by service_role (Function). Authenticated may call only if you
-- later wrap with auth.uid() checks; for now Function uses service_role.
revoke all on function public.charge_credits(uuid, integer, uuid, text) from public;
revoke all on function public.refund_credits(uuid, integer, uuid) from public;
revoke all on function public.grant_iap_credits(uuid, text, text, text, integer, jsonb) from public;
grant execute on function public.charge_credits(uuid, integer, uuid, text) to service_role;
grant execute on function public.refund_credits(uuid, integer, uuid) to service_role;
grant execute on function public.grant_iap_credits(uuid, text, text, text, integer, jsonb) to service_role;
