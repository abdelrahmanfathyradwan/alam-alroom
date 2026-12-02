-- =========================================================
-- Alam El Roum Real Estate — Supabase Schema & Policies
-- Run this entire script once in Supabase SQL Editor.
-- =========================================================

-- 1) Properties Table
create table if not exists public.properties (
  id text primary key,
  reference text not null,
  title text not null,
  purpose text not null check (purpose in ('sale', 'rent')),
  type text not null check (type in ('apartment', 'villa', 'land', 'commercial')),
  price numeric not null default 0,
  area numeric not null default 0,
  bedrooms integer not null default 0,
  bathrooms integer not null default 0,
  governorate text not null default '',
  city text not null default '',
  district text not null default '',
  address text not null default '',
  coordinates jsonb not null default '{"lat": 30.0444, "lng": 31.2357}'::jsonb,
  description text not null default '',
  features jsonb not null default '[]'::jsonb,
  images jsonb not null default '[]'::jsonb,
  featured boolean not null default false,
  created_at date not null default current_date,
  updated_at timestamptz not null default now()
);

-- 2) Site Settings Table (Basic Site Content)
create table if not exists public.site_settings (
  id text primary key default 'default',
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 3) Grant table permissions & Enable Row Level Security
grant usage on schema public to anon, authenticated;
grant select on public.properties, public.site_settings to anon, authenticated;
grant insert, update, delete on public.properties, public.site_settings to authenticated;

alter table public.properties enable row level security;
alter table public.site_settings enable row level security;

-- Public read access
drop policy if exists "Public can read properties" on public.properties;
create policy "Public can read properties"
  on public.properties for select
  using (true);

drop policy if exists "Public can read site_settings" on public.site_settings;
create policy "Public can read site_settings"
  on public.site_settings for select
  using (true);

-- Authenticated admin write access
drop policy if exists "Authenticated can insert properties" on public.properties;
create policy "Authenticated can insert properties"
  on public.properties for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated can update properties" on public.properties;
create policy "Authenticated can update properties"
  on public.properties for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated can delete properties" on public.properties;
create policy "Authenticated can delete properties"
  on public.properties for delete
  to authenticated
  using (true);

drop policy if exists "Authenticated can upsert site_settings" on public.site_settings;
create policy "Authenticated can upsert site_settings"
  on public.site_settings for all
  to authenticated
  using (true)
  with check (true);

-- 4) Storage Bucket for Property Images
insert into storage.buckets (id, name, public)
values ('property-images', 'property-images', true)
on conflict (id) do nothing;

drop policy if exists "Public can view property images" on storage.objects;
create policy "Public can view property images"
  on storage.objects for select
  using (bucket_id = 'property-images');

drop policy if exists "Authenticated can upload property images" on storage.objects;
create policy "Authenticated can upload property images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'property-images');

drop policy if exists "Authenticated can update property images" on storage.objects;
create policy "Authenticated can update property images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'property-images');

drop policy if exists "Authenticated can delete property images" on storage.objects;
create policy "Authenticated can delete property images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'property-images');
