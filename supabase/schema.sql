-- STEEL DESIGN Store: initial Supabase schema
-- Run in Supabase SQL Editor. Authorization relies on server-managed app_metadata.

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  category text not null,
  name_fr text not null,
  name_ar text not null default '',
  name_en text not null default '',
  description_fr text not null default '',
  description_ar text not null default '',
  description_en text not null default '',
  image_path text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at before update on public.products
for each row execute function public.set_updated_at();

create table if not exists public.quote_requests (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  customer_phone text,
  customer_email text,
  preferred_language text not null default 'fr'
    check (preferred_language in ('fr','ar','en')),
  message text not null default '',
  status text not null default 'new'
    check (status in ('new','contacted','quoted','closed')),
  items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists quote_requests_set_updated_at on public.quote_requests;
create trigger quote_requests_set_updated_at before update on public.quote_requests
for each row execute function public.set_updated_at();

alter table public.products enable row level security;
alter table public.quote_requests enable row level security;

-- Public can only see active catalog entries.
drop policy if exists "Public read active products" on public.products;
create policy "Public read active products" on public.products
for select to anon, authenticated using (is_active = true);

-- Admins can manage all products. Role must be set in app_metadata by a trusted admin.
drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products" on public.products
for all to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Visitors can submit quote requests; no public read access is granted.
drop policy if exists "Visitors submit quote requests" on public.quote_requests;
create policy "Visitors submit quote requests" on public.quote_requests
for insert to anon, authenticated
with check (
  length(trim(customer_name)) between 1 and 120
  and length(coalesce(customer_phone,'')) <= 40
  and length(coalesce(customer_email,'')) <= 254
  and length(message) <= 5000
  and jsonb_typeof(items) = 'array'
);

drop policy if exists "Admins read and manage quote requests" on public.quote_requests;
create policy "Admins read and manage quote requests" on public.quote_requests
for all to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Public product images bucket. Admin-only upload/update/delete policies.
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do update set public = true;

drop policy if exists "Public view product images" on storage.objects;
create policy "Public view product images" on storage.objects
for select to anon, authenticated
using (bucket_id = 'product-images');

drop policy if exists "Admins upload product images" on storage.objects;
create policy "Admins upload product images" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'product-images'
  and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);

drop policy if exists "Admins update product images" on storage.objects;
create policy "Admins update product images" on storage.objects
for update to authenticated
using (
  bucket_id = 'product-images'
  and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
)
with check (
  bucket_id = 'product-images'
  and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);

drop policy if exists "Admins delete product images" on storage.objects;
create policy "Admins delete product images" on storage.objects
for delete to authenticated
using (
  bucket_id = 'product-images'
  and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);
