-- Incremental migration: adds Savings Goals (e.g. "Italy Trip") so their
-- monthly contribution can be factored into the cashflow plan. Run once in
-- the Supabase SQL Editor. (supabase/schema.sql has also been updated for
-- fresh setups.)

create table if not exists savings_goals (
  id text primary key,
  user_id uuid not null references auth.users(id) default auth.uid(),
  name text not null,
  target_amount numeric not null,
  current_saved numeric not null default 0,
  monthly_contribution numeric not null default 0,
  target_date date,
  created_at timestamptz default now()
);

alter table savings_goals enable row level security;

create policy "owner access" on savings_goals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
