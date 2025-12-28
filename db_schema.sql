-- StudyFlow DB schema for Supabase
-- Run this in Supabase SQL editor or via psql

-- Enable uuid generation
create extension if not exists "uuid-ossp";

-- profiles table to extend supabase.auth.users
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  role text not null default 'user', -- roles: user, moderator, admin
  stripe_customer_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

-- subscriptions table to track Stripe subscriptions
create table if not exists subscriptions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references profiles(id) on delete cascade,
  stripe_subscription_id text not null,
  stripe_price_id text not null,
  status text not null,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

-- study_plans table created by AI
create table if not exists study_plans (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references profiles(id) on delete cascade,
  title text not null,
  description text,
  goals jsonb not null, -- user's raw goals
  plan jsonb not null, -- generated plan with milestones & tasks
  is_public boolean default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

-- tasks table if you want granular tasks
create table if not exists tasks (
  id uuid primary key default uuid_generate_v4(),
  plan_id uuid references study_plans(id) on delete cascade,
  title text not null,
  notes text,
  due_date timestamptz,
  completed boolean default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

-- Expo push tokens for notifications
create table if not exists expo_push_tokens (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references profiles(id) on delete cascade,
  token text not null,
  platform text,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_studyplans_user on study_plans(user_id);
create index if not exists idx_tasks_plan on tasks(plan_id);

-- Row Level Security (RLS)
alter table profiles enable row level security;
alter table study_plans enable row level security;
alter table tasks enable row level security;
alter table subscriptions enable row level security;
alter table expo_push_tokens enable row level security;

-- Policies:
-- profiles: users can select their own profile; admins can select any
create policy "profiles_select_own_or_admin" on profiles for select using (
  auth.role() = 'authenticated'
  and (
    auth.uid() = id
    or exists (
      select 1 from auth.users u where u.id = auth.uid() and (
        (select role from profiles where id = auth.uid()) = 'admin'
      )
    )
  )
);

-- profiles: users can update their own profile
create policy "profiles_update_own" on profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- study_plans: allow create for authenticated users
create policy "study_plans_insert" on study_plans for insert with check (auth.role() = 'authenticated');

-- study_plans: select if owner or is_public or admin
create policy "study_plans_select" on study_plans for select using (
  is_public = true
  or user_id = auth.uid()
  or exists (
    select 1 from profiles p where p.id = auth.uid() and p.role = 'admin'
  )
);

-- study_plans: update/delete only owner or admin
create policy "study_plans_modify_owner_or_admin" on study_plans for update, delete using (
  user_id = auth.uid()
  or exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
);

-- tasks: similar to study_plans (owner of plan or admin)
create policy "tasks_access" on tasks for all using (
  exists (
    select 1 from study_plans sp where sp.id = tasks.plan_id and (sp.user_id = auth.uid() or sp.is_public = true)
  )
);

-- subscriptions: users only access their own subscriptions; admins can too
create policy "subscriptions_select" on subscriptions for select using (
  user_id = auth.uid()
  or exists (select 1 from profiles p where p.id = auth.uid() and p.role = 'admin')
);

-- expo_push_tokens: user can insert/select their own tokens
create policy "expo_tokens_own" on expo_push_tokens for insert, select using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Trigger to update profiles.updated_at
create or replace function touch_profile_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on profiles;
create trigger trg_profiles_updated_at before update on profiles for each row execute procedure touch_profile_updated_at();

-- Trigger to sync stripe subscription status may be implemented via webhook; keep subscription history in subscriptions table.
