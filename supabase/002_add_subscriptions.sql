-- Incremental migration: adds the subscriptions table to an existing
-- Debt to Zero database. Run this once in the Supabase SQL Editor.
-- (supabase/schema.sql has also been updated to include this for fresh setups.)

create table if not exists subscriptions (
  id text primary key,
  user_id uuid not null references auth.users(id) default auth.uid(),
  name text not null,
  amount numeric not null,
  cadence text not null,
  last_charge_date date not null,
  created_at timestamptz default now()
);

alter table subscriptions enable row level security;

create policy "owner access" on subscriptions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
