create table public.registration_challenges (
  email_key text primary key,
  code_digest text not null,
  issued_at timestamptz not null,
  hour_bucket timestamptz not null,
  sends smallint not null,
  attempts smallint not null default 0,
  consumed boolean not null default false
);

create table public.registration_send_budget (
  hour_bucket timestamptz primary key,
  sends smallint not null
);

alter table public.registration_challenges enable row level security;
alter table public.registration_send_budget enable row level security;
revoke all on public.registration_challenges, public.registration_send_budget
  from public, anon, authenticated;

create function public.reserve_registration_code(p_email_key text, p_code_digest text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  issued timestamptz := statement_timestamp();
  bucket timestamptz := date_trunc('hour', issued);
begin
  -- Serialize reservations so all function instances share the same sending budget.
  perform pg_advisory_xact_lock(48022199);

  if exists (
    select 1 from public.registration_challenges
    where email_key = p_email_key and (
      issued_at > issued - interval '60 seconds'
      or (hour_bucket = bucket and sends >= 5)
    )
  ) then
    return false;
  end if;

  insert into public.registration_send_budget as budget (hour_bucket, sends)
    values (bucket, 1)
  on conflict (hour_bucket) do update set sends = budget.sends + 1
    where budget.sends < 30;
  if not found then
    return false;
  end if;

  delete from public.registration_send_budget where hour_bucket < bucket;
  delete from public.registration_challenges where issued_at < issued - interval '1 day';

  insert into public.registration_challenges as challenge
    (email_key, code_digest, issued_at, hour_bucket, sends)
    values (p_email_key, p_code_digest, issued, bucket, 1)
  on conflict (email_key) do update set
    code_digest = excluded.code_digest,
    issued_at = excluded.issued_at,
    hour_bucket = excluded.hour_bucket,
    sends = case when challenge.hour_bucket = bucket then challenge.sends + 1 else 1 end,
    attempts = 0,
    consumed = false;
  return true;
end;
$$;

create function public.consume_registration_code(p_email_key text, p_code_digest text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  matched boolean;
begin
  update public.registration_challenges
  set attempts = attempts + 1,
      consumed = (code_digest = p_code_digest)
  where email_key = p_email_key
    and not consumed
    and attempts < 5
    and issued_at > statement_timestamp() - interval '10 minutes'
  returning consumed into matched;
  return coalesce(matched, false);
end;
$$;

revoke all on function public.reserve_registration_code(text, text),
  public.consume_registration_code(text, text) from public, anon, authenticated;
grant execute on function public.reserve_registration_code(text, text),
  public.consume_registration_code(text, text) to service_role;
