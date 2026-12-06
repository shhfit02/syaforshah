-- Pilihan: masukkan beberapa hadiah contoh (hanya jika jadual hadiah masih kosong).
-- Ubah atau padam di Table Editor → hadiah. Lajur "susunan" menentukan turutan (kecil dahulu).
insert into public.hadiah (nama, keterangan, pautan, susunan)
select v.nama, v.keterangan, v.pautan, v.susunan
from (values
  ('Periuk nasi elektrik', 'Saiz 1.8 liter', null::text, 1),
  ('Set cadar saiz king', 'Warna lembut, cotton', null, 2),
  ('Set pinggan mangkuk', 'Untuk 6 orang', null, 3),
  ('Pembancuh (blender)', null, null, 4),
  ('Seterika wap', null, null, 5),
  ('Set tuala mandi', null, null, 6)
) as v(nama, keterangan, pautan, susunan)
where not exists (select 1 from public.hadiah);
