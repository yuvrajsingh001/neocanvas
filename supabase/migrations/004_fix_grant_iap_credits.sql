-- Fix ambiguous "credits" in grant_iap_credits (RETURNS TABLE OUT vars vs profiles.credits).
-- Safe to run alone in SQL Editor; does not re-run 001.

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
