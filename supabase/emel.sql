-- =========================================================
-- Jemputan Kahwin Shah & Syaf — lajur emel untuk RSVP
-- Jalankan sekali dalam Supabase Dashboard → SQL Editor,
-- SELEPAS schema.sql. Selamat dijalankan semula (idempotent).
-- =========================================================

alter table public.rsvp add column if not exists emel text;

alter table public.rsvp drop constraint if exists rsvp_emel_sah;
alter table public.rsvp add constraint rsvp_emel_sah
  check (emel is null or (char_length(emel) <= 254 and emel ~ '^[^\s@]+@[^\s@]+\.[^\s@]+$'));

-- Indeks untuk had anti-spam (kiraan emel kepada alamat yang sama dalam 24 jam).
create index if not exists rsvp_emel_created_at_idx on public.rsvp (emel, created_at desc) where emel is not null;

-- Tetamu boleh MENGISI emel, tetapi TIDAK boleh membacanya.
-- (Tiada "grant select (emel)": emel hanya dilihat oleh anda di Table Editor
--  dan oleh Edge Function rsvp-emel yang menggunakan service role.)
grant insert (emel) on table public.rsvp to anon, authenticated;
