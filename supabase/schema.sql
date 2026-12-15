-- Supabase Schema for Waney & Co Store (store_developers & store_products)

create table if not exists public.store_developers (
  id uuid primary key default gen_random_uuid(),
  telegram_id text unique not null,
  full_name text not null,
  studio_name text not null,
  telegram_username text not null,
  phone_number text not null,
  bio text not null default '',
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.store_products (
  id text primary key,
  title text not null,
  tagline text not null,
  description text not null,
  category text not null check (category in ('Mobile Apps', 'PC Apps', 'Games', 'Websites', 'Telegram Bots')),
  platform text not null,
  version text not null default 'v1.0.0',
  icon_url text not null,
  preview_url text,
  screenshots jsonb not null default '[]'::jsonb,
  action_url text not null,
  features jsonb not null default '[]'::jsonb,
  requirements text not null default '',
  is_featured boolean not null default false,
  downloads_count integer not null default 0,
  source text not null default 'community' check (source in ('official', 'community')),
  author_name text not null default 'Waney & Co',
  author_telegram text,
  developer_telegram_id text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_store_developers_status on public.store_developers(status);
create index if not exists idx_store_products_status on public.store_products(status);
create index if not exists idx_store_products_developer_tg on public.store_products(developer_telegram_id);

alter table public.store_developers enable row level security;
alter table public.store_products enable row level security;

-- Public read of approved products (no login required for visitors)
drop policy if exists "Public can read approved products" on public.store_products;
create policy "Public can read approved products"
  on public.store_products
  for select
  using (status = 'approved');
