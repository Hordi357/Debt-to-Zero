-- Adds debt payment logging, balance-over-time snapshots (for actual-vs-plan
-- progress tracking), and one-time lump sum payments (tax refunds, bonuses).

create table if not exists debt_payments (
  id text primary key,
  user_id uuid not null references auth.users(id) default auth.uid(),
  debt_id text not null,
  date date not null,
  amount numeric not null,
  created_at timestamptz default now()
);

create table if not exists balance_snapshots (
  id text primary key,
  user_id uuid not null references auth.users(id) default auth.uid(),
  date date not null,
  total_balance numeric not null,
  created_at timestamptz default now()
);

create table if not exists lump_sums (
  id text primary key,
  user_id uuid not null references auth.users(id) default auth.uid(),
  name text not null,
  amount numeric not null,
  date date not null,
  created_at timestamptz default now()
);

alter table debt_payments enable row level security;
alter table balance_snapshots enable row level security;
alter table lump_sums enable row level security;

create policy "owner access" on debt_payments
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "owner access" on balance_snapshots
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "owner access" on lump_sums
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
