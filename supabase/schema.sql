-- ============================================================================
-- MİNARE — Premium QR Menü & Canlı Garson Çağrı Sistemi
-- Supabase PostgreSQL Şeması (SQL Editor'e yapıştırıp Run'a basın)
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. İŞLETMELER (VENUES)
create table if not exists public.venues (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  subtitle text not null default '',
  concept text not null default 'restaurant' check (concept in ('restaurant', 'cafe', 'bistro')),
  theme text not null default 'atelier' check (theme in ('atelier', 'roastery', 'bistro', 'aegean', 'botanical', 'patisserie')),
  accent_color text,
  hero_image text not null default '',
  address text not null default '',
  phone text not null default '',
  wifi_name text not null default '',
  wifi_password text not null default '',
  google_review_url text not null default '',
  hours text not null default '09:00 – 23:30',
  currency text not null default '₺',
  table_count integer not null default 20 check (table_count > 0 and table_count <= 200),
  owner_pin text not null default '1234',
  view_count integer not null default 0,
  announcement_enabled boolean not null default false,
  announcement_text text not null default '',
  custom_domain text not null default '',
  created_at timestamptz not null default now()
);

-- 2. KATEGORİLER (CATEGORIES)
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues(id) on delete cascade,
  name_tr text not null,
  name_en text not null default '',
  start_hour integer check (start_hour is null or (start_hour >= 0 and start_hour <= 23)),
  end_hour integer check (end_hour is null or (end_hour >= 0 and end_hour <= 23)),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_categories_venue_order
  on public.categories (venue_id, sort_order);

-- 3. MENÜ ÜRÜNLERİ (MENU ITEMS)
create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  name_tr text not null,
  name_en text not null default '',
  description_tr text not null default '',
  description_en text not null default '',
  price numeric(10, 2) not null check (price >= 0),
  image_url text not null default '',
  is_available boolean not null default true,
  is_featured boolean not null default false,
  prep_minutes integer not null default 12,
  calories integer,
  tags text[] not null default '{}',
  allergens text[] not null default '{}',
  pairing_item_id uuid references public.menu_items(id) on delete set null,
  view_count integer not null default 0,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_menu_items_venue_cat_order
  on public.menu_items (venue_id, category_id, sort_order);

create index if not exists idx_menu_items_pairing
  on public.menu_items (pairing_item_id) where pairing_item_id is not null;

-- 4. CANLI GARSON ÇAĞRILARI (WAITER CALLS)
create table if not exists public.waiter_calls (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues(id) on delete cascade,
  table_label text not null,
  request_type text not null default 'general'
    check (request_type in ('order', 'bill', 'water', 'general')),
  note text not null default '',
  status text not null default 'pending' check (status in ('pending', 'acknowledged', 'preparing', 'resolved')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists idx_waiter_calls_venue_status
  on public.waiter_calls (venue_id, status, created_at desc);

-- 5. AKILLI GOOGLE 5 YILDIZ KALKANI — GİZLİ MİSAFİR GERİ BİLDİRİMLERİ
create table if not exists public.guest_feedback (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues(id) on delete cascade,
  table_label text not null default 'Masa 01',
  rating integer not null check (rating >= 1 and rating <= 5),
  comment text not null default '',
  contact text not null default '',
  routed_to_google boolean not null default false,
  status text not null default 'new' check (status in ('new', 'read')),
  created_at timestamptz not null default now()
);

create index if not exists idx_guest_feedback_venue_created
  on public.guest_feedback (venue_id, created_at desc);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.venues enable row level security;
alter table public.categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.waiter_calls enable row level security;
alter table public.guest_feedback enable row level security;

-- Not: Yarınki hızlı saha demosu ve anında mekan kurulumu için anon/authenticated
-- erişimi açıktır. Prodüksiyonda her işletmeye Supabase Auth hesabı bağladığınızda
-- write politikalarını `(select auth.uid()) = owner_id` şeklinde daraltabilirsiniz.

create policy "Public read venues"
  on public.venues for select to anon, authenticated using (true);
create policy "Manage venues"
  on public.venues for all to anon, authenticated using (true) with check (true);

create policy "Public read categories"
  on public.categories for select to anon, authenticated using (true);
create policy "Manage categories"
  on public.categories for all to anon, authenticated using (true) with check (true);

create policy "Public read menu items"
  on public.menu_items for select to anon, authenticated using (true);
create policy "Manage menu items"
  on public.menu_items for all to anon, authenticated using (true) with check (true);

create policy "Public read waiter calls"
  on public.waiter_calls for select to anon, authenticated using (true);
create policy "Public create waiter calls"
  on public.waiter_calls for insert to anon, authenticated with check (true);
create policy "Manage waiter calls"
  on public.waiter_calls for update to anon, authenticated using (true) with check (true);
create policy "Delete waiter calls"
  on public.waiter_calls for delete to anon, authenticated using (true);

create policy "Public read guest feedback"
  on public.guest_feedback for select to anon, authenticated using (true);
create policy "Public create guest feedback"
  on public.guest_feedback for insert to anon, authenticated with check (true);
create policy "Manage guest feedback"
  on public.guest_feedback for update to anon, authenticated using (true) with check (true);
create policy "Delete guest feedback"
  on public.guest_feedback for delete to anon, authenticated using (true);

-- ============================================================================
-- SUPABASE REALTIME (Anlık Garson Çağrısı & Canlı Menü Senkronizasyonu)
-- ============================================================================
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'waiter_calls'
  ) then
    alter publication supabase_realtime add table public.waiter_calls;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'menu_items'
  ) then
    alter publication supabase_realtime add table public.menu_items;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'venues'
  ) then
    alter publication supabase_realtime add table public.venues;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and tablename = 'guest_feedback'
  ) then
    alter publication supabase_realtime add table public.guest_feedback;
  end if;
end $$;

-- ============================================================================
-- SUPABASE STORAGE: MİNARE ÜRÜN & KAPAK FOTOĞRAFLARI (CDN)
-- ============================================================================
do $$
begin
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values (
    'minare-media',
    'minare-media',
    true,
    5242880,
    array['image/webp', 'image/jpeg', 'image/png']
  )
  on conflict (id) do nothing;
exception when others then
  null;
end $$;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'Public read minare media') then
    create policy "Public read minare media" on storage.objects for select to anon, authenticated using (bucket_id = 'minare-media');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'Upload minare media') then
    create policy "Upload minare media" on storage.objects for insert to anon, authenticated with check (bucket_id = 'minare-media');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'Update minare media') then
    create policy "Update minare media" on storage.objects for update to anon, authenticated using (bucket_id = 'minare-media') with check (bucket_id = 'minare-media');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'Delete minare media') then
    create policy "Delete minare media" on storage.objects for delete to anon, authenticated using (bucket_id = 'minare-media');
  end if;
exception when insufficient_privilege then
  null;
end $$;

notify pgrst, 'reload schema';

