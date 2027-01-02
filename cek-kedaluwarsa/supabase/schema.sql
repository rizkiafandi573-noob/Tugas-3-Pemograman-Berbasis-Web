-- ============================================================
-- Cek Kedaluwarsa — tabel database Supabase
-- Cara pakai: Supabase › SQL Editor › New query › tempel semua › Run
-- Aman dijalankan berulang kali.
-- ============================================================

-- 1. Tabel batch barang
create table if not exists public.batches (
  id               uuid primary key default gen_random_uuid(),
  nama             text not null check (length(trim(nama)) > 0),
  barcode          text,
  sku              text,
  kategori         text,
  nomor_batch      text not null check (length(trim(nomor_batch)) > 0),
  tgl_kedaluwarsa  date not null,
  jumlah           integer not null check (jumlah >= 0),
  area             text,
  rak              text,
  slot             text,
  catatan          text,
  dibuat_oleh      uuid references auth.users(id) default auth.uid(),
  dibuat_pada      timestamptz not null default now()
);

-- Barang yang sama (barcode, atau nama bila barcode kosong) + nomor batch yang sama tidak boleh ganda
create unique index if not exists batches_unik
  on public.batches ((coalesce(nullif(trim(barcode), ''), lower(trim(nama)))), (lower(trim(nomor_batch))));

create index if not exists batches_barcode on public.batches (barcode);
create index if not exists batches_exp on public.batches (tgl_kedaluwarsa);

-- 2. Tabel hasil pemeriksaan fisik (hanya bisa ditambah, tidak bisa diubah/dihapus)
create table if not exists public.inspections (
  id              uuid primary key default gen_random_uuid(),
  batch_id        uuid references public.batches(id) on delete set null,
  jumlah_fisik    integer check (jumlah_fisik >= 0),
  tgl_fisik       date,
  hasil           text not null,
  catatan         text,
  diperiksa_oleh  uuid references auth.users(id) default auth.uid(),
  diperiksa_pada  timestamptz not null default now()
);

create index if not exists inspections_batch on public.inspections (batch_id);

-- 3. Kunci tabel: hanya pengguna yang sudah login
alter table public.batches enable row level security;
alter table public.inspections enable row level security;

drop policy if exists "tim baca batch" on public.batches;
drop policy if exists "tim tambah batch" on public.batches;
drop policy if exists "tim ubah batch" on public.batches;
drop policy if exists "tim hapus batch" on public.batches;
drop policy if exists "tim baca pemeriksaan" on public.inspections;
drop policy if exists "tim catat pemeriksaan" on public.inspections;

create policy "tim baca batch"    on public.batches for select to authenticated using (true);
create policy "tim tambah batch"  on public.batches for insert to authenticated with check (true);
create policy "tim ubah batch"    on public.batches for update to authenticated using (true) with check (true);
create policy "tim hapus batch"   on public.batches for delete to authenticated using (true);

create policy "tim baca pemeriksaan"  on public.inspections for select to authenticated using (true);
create policy "tim catat pemeriksaan" on public.inspections for insert to authenticated with check (diperiksa_oleh = auth.uid());
