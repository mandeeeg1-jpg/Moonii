-- moonii beta v1: push notifications + "who is logging" view.
-- Additive only: creates two tables, one view and their policies. It does not
-- change or remove any existing data. Run once in the Supabase SQL editor (or
-- `supabase db push`). Needs Mandeep's approval before it runs in production.

-- 1. One row per phone that has allowed moonii notifications.
--    Removed automatically when the account is deleted (on delete cascade).
create table if not exists public.push_subscriptions (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  last_sent_at timestamptz
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;
grant select, insert, update, delete on table public.push_subscriptions to authenticated;
grant usage, select on sequence public.push_subscriptions_id_seq to authenticated;

drop policy if exists "Users manage their own push subscriptions" on public.push_subscriptions;
create policy "Users manage their own push subscriptions"
  on public.push_subscriptions
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 2. What the reminder service has already sent, so nobody gets the same
--    reminder twice in one day. Only the service (service role) writes here.
create table if not exists public.notification_log (
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,          -- log | helped | headsup | mind | movement | nourishment
  local_date date not null,    -- the day in the tester's own time zone
  sent_at timestamptz not null default now(),
  primary key (user_id, kind, local_date)
);
alter table public.notification_log enable row level security;
-- No policies for authenticated users: the app never reads or writes this.

-- 3. The notification keys (VAPID). The reminder service creates them itself
--    on its first run and keeps them here, so nobody ever copies or sends a
--    key. Only the service (service role) can read this table. The app reads
--    the PUBLIC key through get_push_public_key().
create table if not exists public.push_config (
  id int primary key default 1 check (id = 1),
  vapid_public text not null,
  vapid_private text not null,
  created_at timestamptz not null default now()
);
alter table public.push_config enable row level security;
revoke all on public.push_config from anon, authenticated;

create or replace function public.get_push_public_key()
returns text
language sql
stable
security definer
set search_path = public
as $$ select vapid_public from public.push_config where id = 1 $$;
revoke all on function public.get_push_public_key() from public;
grant execute on function public.get_push_public_key() to anon, authenticated;

-- 4. Beta check: who is logging and who is not. One row per tester.
--    Not granted to app users. Read it in the Supabase SQL editor:
--      select * from public.beta_logging_activity order by last_log_date desc nulls last;
create or replace view public.beta_logging_activity as
select
  u.id as user_id,
  u.email,
  u.created_at::date as signed_up,
  logs.last_log_date,
  coalesce(logs.days_logged, 0) as days_logged,
  coalesce(logs.days_logged_last_7, 0) as days_logged_last_7,
  (current_date - logs.last_log_date) as days_since_last_log,
  coalesce((o.responses -> 'betaExtras' -> 'notifications' ->> 'enabled')::boolean, false) as notifications_on,
  exists (select 1 from public.push_subscriptions s where s.user_id = u.id) as has_push_phone
from auth.users u
left join public.user_onboarding o on o.user_id = u.id
left join lateral (
  select
    max(d.key::date) as last_log_date,
    count(*) as days_logged,
    count(*) filter (where d.key::date >= current_date - 6) as days_logged_last_7
  from jsonb_each(coalesce(o.responses -> 'dailyLogs', '{}'::jsonb)) d
  where d.key ~ '^\d{4}-\d{2}-\d{2}$'
    and coalesce((d.value ->> 'deleted')::boolean, false) = false
) logs on true;

revoke all on public.beta_logging_activity from anon, authenticated;
