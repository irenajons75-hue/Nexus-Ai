-- Supabase schema for AlertFlow
create table if not exists public.user_portfolios (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  wallet_address text,
  eth_balance numeric default 1.45,
  btc_balance numeric default 0.082,
  usdt_balance numeric default 1250.00,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.user_portfolios enable row level security;

create policy "Users can view own portfolio" on public.user_portfolios
  for select using (auth.uid() = user_id);

create policy "Users can insert own portfolio" on public.user_portfolios
  for insert with check (auth.uid() = user_id);

create policy "Users can update own portfolio" on public.user_portfolios
  for update using (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text DEFAULT '',
  role text DEFAULT 'user',
  created_at timestamptz DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);