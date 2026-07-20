-- Incremental migration: adds itemized Bills (replacing the old single
-- "Essential spending" number) and renames the budget catch-all field to
-- "discretionary" to reflect its new, narrower meaning. Run once in the
-- Supabase SQL Editor. (supabase/schema.sql has also been updated for
-- fresh setups.)

create table if not exists bills (
  id text primary key,
  user_id uuid not null references auth.users(id) default auth.uid(),
  name text not null,
  amount numeric not null,
  cadence text not null,
  created_at timestamptz default now()
);

alter table bills enable row level security;

create policy "owner access" on bills
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

alter table user_settings rename column essential_monthly to discretionary_monthly;
alter table user_settings drop column if exists lifestyle_monthly;
