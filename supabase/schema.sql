-- =========================================================
-- Jemputan Kahwin Shah & Syaf — skema RSVP & ucapan
-- Jalankan sekali dalam Supabase Dashboard → SQL Editor.
-- Selamat dijalankan semula (idempotent).
-- =========================================================

create table if not exists public.rsvp (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  nama        text        not null,
  hadir       boolean     not null,
  bilangan    smallint    not null,
  ucapan      text,
  constraint rsvp_nama_panjang    check (char_length(btrim(nama)) between 1 and 80),
  constraint rsvp_bilangan_sah    check ((hadir and bilangan between 1 and 10) or (not hadir and bilangan = 0)),
  constraint rsvp_ucapan_panjang  check (ucapan is null or char_length(ucapan) <= 500)
);

create index if not exists rsvp_created_at_idx on public.rsvp (created_at desc);

-- ---------------------------------------------------------
-- Keselamatan
-- Orang awam (anon) boleh:
--   • MENAMBAH RSVP (nama, hadir, bilangan, ucapan sahaja)
--   • MEMBACA nama + ucapan + created_at bagi baris yang ada ucapan
-- Orang awam TIDAK boleh membaca hadir/bilangan, mengubah atau memadam apa-apa.
-- Senarai penuh hanya boleh dilihat oleh anda di Dashboard → Table Editor.
-- ---------------------------------------------------------
alter table public.rsvp enable row level security;

revoke all on table public.rsvp from anon, authenticated;
grant insert (nama, hadir, bilangan, ucapan) on table public.rsvp to anon, authenticated;
grant select (nama, ucapan, created_at)      on table public.rsvp to anon, authenticated;

drop policy if exists "tetamu boleh hantar rsvp" on public.rsvp;
create policy "tetamu boleh hantar rsvp"
  on public.rsvp for insert
  to anon, authenticated
  with check (char_length(btrim(nama)) between 1 and 80);

drop policy if exists "orang awam boleh baca ucapan" on public.rsvp;
create policy "orang awam boleh baca ucapan"
  on public.rsvp for select
  to anon, authenticated
  using (ucapan is not null);
