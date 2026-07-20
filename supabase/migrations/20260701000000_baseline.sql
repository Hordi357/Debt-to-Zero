-- Baseline migration representing the schema already live in production as of
-- 2026-07-20 (previously applied by hand via the SQL Editor: schema.sql,
-- 002_add_subscriptions.sql, 003_add_bills.sql, 004_add_savings_goals.sql).
-- Marked as already-applied via `supabase migration repair` rather than run,
-- since the tables already exist. New schema changes from here on are new
-- migration files applied via `supabase db push`.

create table if not exists debts (
  id text primary key,
  user_id uuid not null references auth.users(id) default auth.uid(),
  name text not null,
  balance numeric not null,
  apr numeric not null,
  min_payment numeric not null,
  created_at timestamptz default now()
);

create table if not exists income_sources (
  id text primary key,
  user_id uuid not null references auth.users(id) default auth.uid(),
  name text not null,
  monthly_amount numeric not null,
  created_at timestamptz default now()
);

create table if not exists bills (
  id text primary key,
  user_id uuid not null references auth.users(id) default auth.uid(),
  name text not null,
  amount numeric not null,
  cadence text not null,
  created_at timestamptz default now()
);

create table if not exists transactions (
  id text primary key,
  user_id uuid not null references auth.users(id) default auth.uid(),
  date date not null,
  description text not null,
  amount numeric not null,
  created_at timestamptz default now()
);

create table if not exists user_settings (
  user_id uuid primary key references auth.users(id) default auth.uid(),
  discretionary_monthly numeric not null default 0,
  extra_payment numeric not null default 0,
  updated_at timestamptz default now()
);

create table if not exists subscriptions (
  id text primary key,
  user_id uuid not null references auth.users(id) default auth.uid(),
  name text not null,
  amount numeric not null,
  cadence text not null,
  last_charge_date date not null,
  created_at timestamptz default now()
);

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

alter table debts enable row level security;
alter table income_sources enable row level security;
alter table bills enable row level security;
alter table transactions enable row level security;
alter table user_settings enable row level security;
alter table subscriptions enable row level security;
alter table savings_goals enable row level security;

create policy "owner access" on debts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "owner access" on income_sources
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "owner access" on bills
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "owner access" on transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "owner access" on user_settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "owner access" on subscriptions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "owner access" on savings_goals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
