-- Lin Crystal DIY MVP schema
-- Run this in Supabase SQL Editor before starting the app.

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.beads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  english_name text not null,
  image_url text,
  image_path text,
  size_mm numeric(8, 2) not null check (size_mm > 0),
  unit_price_bhd numeric(10, 3) not null default 0 check (unit_price_bhd >= 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  category text not null default 'Other' check (
    category in ('Rose Quartz', 'Amethyst', 'Tiger Eye', 'Agate', 'Fluorite', 'Accessory', 'Other')
  ),
  effects text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_beads_updated_at on public.beads;
create trigger set_beads_updated_at
before update on public.beads
for each row execute function public.set_updated_at();

create table if not exists public.designs (
  id uuid primary key default gen_random_uuid(),
  share_slug text not null unique,
  items jsonb not null default '[]'::jsonb,
  bead_total_bhd numeric(10, 3) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_name text not null,
  customer_phone text not null,
  notes text,
  status text not null default 'new' check (status in ('new', 'making', 'completed', 'cancelled')),
  bead_total_bhd numeric(10, 3) not null default 0,
  handmade_fee_bhd numeric(10, 3) not null default 2,
  total_bhd numeric(10, 3) not null default 0,
  design_share_slug text references public.designs(share_slug) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_orders_updated_at on public.orders;
create trigger set_orders_updated_at
before update on public.orders
for each row execute function public.set_updated_at();

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  bead_id uuid references public.beads(id) on delete set null,
  bead_name text not null,
  bead_english_name text not null,
  bead_image_url text,
  category text not null,
  size_mm numeric(8, 2) not null,
  unit_price_bhd numeric(10, 3) not null,
  quantity integer not null default 1 check (quantity > 0),
  position integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  role text not null default 'admin',
  created_at timestamptz not null default now()
);

create index if not exists beads_category_idx on public.beads(category);
create index if not exists beads_active_stock_idx on public.beads(active, stock_quantity);
create index if not exists orders_status_created_idx on public.orders(status, created_at desc);
create index if not exists order_items_order_id_idx on public.order_items(order_id);
create index if not exists designs_share_slug_idx on public.designs(share_slug);

alter table public.beads enable row level security;
alter table public.designs enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.admin_users enable row level security;

drop policy if exists "Public can read active beads" on public.beads;
create policy "Public can read active beads"
on public.beads
for select
using (active = true and stock_quantity > 0);

drop policy if exists "Public can read shared designs" on public.designs;
create policy "Public can read shared designs"
on public.designs
for select
using (true);

-- Orders and admin writes are intentionally handled by Next.js API routes with the
-- Supabase service role key. Do not expose SUPABASE_SERVICE_ROLE_KEY to browsers.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'bead-images',
  'bead-images',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can read bead images" on storage.objects;
create policy "Public can read bead images"
on storage.objects
for select
using (bucket_id = 'bead-images');
