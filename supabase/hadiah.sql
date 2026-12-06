-- =========================================================
-- Jemputan Kahwin Shah & Syaf — senarai hadiah
-- Jalankan sekali dalam Supabase Dashboard → SQL Editor
-- (selepas schema.sql). Selamat dijalankan semula.
-- =========================================================

-- Senarai hadiah: anda isi sendiri di Table Editor → hadiah
create table if not exists public.hadiah (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  nama        text        not null,
  keterangan  text,
  pautan      text,
  susunan     integer     not null default 0,
  constraint hadiah_nama_panjang       check (char_length(btrim(nama)) between 1 and 120),
  constraint hadiah_keterangan_panjang check (keterangan is null or char_length(keterangan) <= 300),
  constraint hadiah_pautan_sah         check (pautan is null or pautan ~* '^https?://')
);

-- Tanda hadiah oleh tetamu: satu hadiah hanya boleh ditanda sekali (UNIQUE)
create table if not exists public.tuntutan_hadiah (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  hadiah_id   bigint      not null unique references public.hadiah (id) on delete cascade,
  nama        text        not null,
  constraint tuntutan_nama_panjang check (char_length(btrim(nama)) between 1 and 80)
);

-- ---------------------------------------------------------
-- Keselamatan
-- Orang awam boleh:
--   • MEMBACA senarai hadiah
--   • MENANDA hadiah (hadiah_id + nama)
--   • MELIHAT hadiah mana yang sudah ditanda (hadiah_id sahaja)
-- Orang awam TIDAK boleh melihat SIAPA yang menanda, membatalkan tanda,
-- atau mengubah senarai hadiah. Itu hanya anda di Table Editor.
-- ---------------------------------------------------------
alter table public.hadiah          enable row level security;
alter table public.tuntutan_hadiah enable row level security;

revoke all on table public.hadiah          from anon, authenticated;
revoke all on table public.tuntutan_hadiah from anon, authenticated;

grant select (id, nama, keterangan, pautan, susunan) on table public.hadiah to anon, authenticated;
grant insert (hadiah_id, nama)                       on table public.tuntutan_hadiah to anon, authenticated;
grant select (hadiah_id)                             on table public.tuntutan_hadiah to anon, authenticated;

drop policy if exists "orang awam boleh baca hadiah" on public.hadiah;
create policy "orang awam boleh baca hadiah"
  on public.hadiah for select
  to anon, authenticated
  using (true);

drop policy if exists "tetamu boleh tanda hadiah" on public.tuntutan_hadiah;
create policy "tetamu boleh tanda hadiah"
  on public.tuntutan_hadiah for insert
  to anon, authenticated
  with check (char_length(btrim(nama)) between 1 and 80);

drop policy if exists "orang awam boleh lihat hadiah yang ditanda" on public.tuntutan_hadiah;
create policy "orang awam boleh lihat hadiah yang ditanda"
  on public.tuntutan_hadiah for select
  to anon, authenticated
  using (true);
