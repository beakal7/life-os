create table public.life_dashboard_days (
 user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 date date not null check (date between '2027-01-01' and '2027-12-31'),
 psalms_count integer not null default 0 check (psalms_count between 0 and 30),
 mahlet_status text not null default 'none' check (mahlet_status in ('none','planned','attended')),
 updated_at timestamptz not null default now(),
 primary key (user_id,date)
);
create table public.life_savings_plan (
 user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 target numeric(14,2) not null check (target > 0 and target <= 10000000000),
 deadline date not null,
 saved numeric(14,2) check (saved >= 0 and saved <= 10000000000),
 updated_at timestamptz not null default now()
);
alter table public.life_dashboard_days enable row level security;
alter table public.life_dashboard_days force row level security;
alter table public.life_savings_plan enable row level security;
alter table public.life_savings_plan force row level security;
revoke all on public.life_dashboard_days, public.life_savings_plan from anon, public, authenticated;
grant select,insert,update on public.life_dashboard_days,public.life_savings_plan to authenticated;
create policy dashboard_days_select_own on public.life_dashboard_days for select to authenticated using ((select auth.uid()) = user_id);
create policy dashboard_days_insert_own on public.life_dashboard_days for insert to authenticated with check ((select auth.uid()) = user_id);
create policy dashboard_days_update_own on public.life_dashboard_days for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy savings_plan_select_own on public.life_savings_plan for select to authenticated using ((select auth.uid()) = user_id);
create policy savings_plan_insert_own on public.life_savings_plan for insert to authenticated with check ((select auth.uid()) = user_id);
create policy savings_plan_update_own on public.life_savings_plan for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
