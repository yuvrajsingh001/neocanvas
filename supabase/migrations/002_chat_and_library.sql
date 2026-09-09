-- neoCanvas: account chat history + library items (AI art in Library)
-- Run in Supabase → SQL Editor after 001_neocanvas_core.sql

-- ---------------------------------------------------------------------------
-- Chat sessions (Create tab) — one row per session, messages as jsonb
-- ---------------------------------------------------------------------------

create table if not exists public.chat_sessions (
  id text primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null default 'New Session',
  messages jsonb not null default '[]'::jsonb,
  options jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_chat_sessions_user_updated
  on public.chat_sessions (user_id, updated_at desc);

-- ---------------------------------------------------------------------------
-- Library items — AI (and later phone/catalog) history per account
-- ---------------------------------------------------------------------------

create table if not exists public.library_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('ai', 'phone', 'catalog')),
  mime text not null,
  url text not null,
  thumbnail_url text,
  prompt text,
  title text,
  source_job_id uuid references public.ai_jobs (id) on delete set null,
  meta jsonb,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index if not exists idx_library_items_user_job
  on public.library_items (user_id, source_job_id)
  where source_job_id is not null and deleted_at is null;

create index if not exists idx_library_items_user_created
  on public.library_items (user_id, created_at desc)
  where deleted_at is null;

create index if not exists idx_library_items_user_kind
  on public.library_items (user_id, kind, created_at desc)
  where deleted_at is null;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.chat_sessions enable row level security;
alter table public.library_items enable row level security;

drop policy if exists "chat_sessions_select_own" on public.chat_sessions;
create policy "chat_sessions_select_own"
  on public.chat_sessions for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "chat_sessions_insert_own" on public.chat_sessions;
create policy "chat_sessions_insert_own"
  on public.chat_sessions for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "chat_sessions_update_own" on public.chat_sessions;
create policy "chat_sessions_update_own"
  on public.chat_sessions for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "chat_sessions_delete_own" on public.chat_sessions;
create policy "chat_sessions_delete_own"
  on public.chat_sessions for delete to authenticated
  using (user_id = auth.uid());

drop policy if exists "library_items_select_own" on public.library_items;
create policy "library_items_select_own"
  on public.library_items for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "library_items_insert_own" on public.library_items;
create policy "library_items_insert_own"
  on public.library_items for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "library_items_update_own" on public.library_items;
create policy "library_items_update_own"
  on public.library_items for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "library_items_delete_own" on public.library_items;
create policy "library_items_delete_own"
  on public.library_items for delete to authenticated
  using (user_id = auth.uid());

grant select, insert, update, delete on public.chat_sessions to authenticated;
grant select, insert, update, delete on public.library_items to authenticated;
grant all on public.chat_sessions to service_role;
grant all on public.library_items to service_role;
