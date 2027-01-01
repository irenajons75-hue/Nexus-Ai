-- AlertFlow Database Schema for Supabase
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create table if not exists public.price_alerts (
  id bigserial primary key,
  user_id uuid references auth.users on delete cascade not null,
  asset text not null,
  target_price numeric not null,
  is_active boolean default true not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.price_alerts enable row level security;

create policy "Users can view own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);

create policy "Users can view own alerts" on public.price_alerts for select using (auth.uid() = user_id);
create policy "Users can insert own alerts" on public.price_alerts for insert with check (auth.uid() = user_id);
create policy "Users can delete own alerts" on public.price_alerts for delete using (auth.uid() = user_id);