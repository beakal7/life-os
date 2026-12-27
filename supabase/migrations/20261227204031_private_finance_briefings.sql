create table public.finance_briefings (
  user_id uuid not null references auth.users(id) on delete cascade,
  briefing_date date not null,
  generated_at timestamptz not null default now(),
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 65536),
  primary key (user_id, briefing_date)
);
alter table public.finance_briefings enable row level security;
alter table public.finance_briefings force row level security;
revoke all on public.finance_briefings from public, anon, authenticated;
grant select on public.finance_briefings to authenticated;
create policy "Owner reads finance briefing" on public.finance_briefings for select to authenticated using ((select auth.uid()) = user_id);
