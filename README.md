# Jemputan Kahwin Shah & Syaf

Kad jemputan perkahwinan online bertema maroon & cream. Ia ialah laman statik biasa (HTML, CSS dan JavaScript) tanpa sebarang pemasangan. Anda boleh buka `index.html` terus dalam pelayar untuk melihatnya.

## 1. Tukar maklumat contoh

Cari perkataan **`TUKAR`** dalam `index.html` dan `config.js`. Setiap tempat bertanda itu ialah maklumat contoh:

| Apa | Di mana |
|---|---|
| Nama penuh ibu bapa yang menjemput | `index.html` → bahagian *Jemputan* |
| Waktu tamat majlis | *Jemputan* → *Masa*, dan `data-majlis-tamat` pada `<body>` |
| Tempat / alamat / peta | *Jemputan*, *Lokasi* (alamat, `iframe` peta, butang Google Maps & Waze), `og:description` |
| Aturcara | *Aturcara majlis* |
| Warna pakaian | *Panduan pakaian* |
| Tarikh akhir RSVP | *Sahkan kehadiran* |
| Nama & nombor telefon | *Hubungi kami*. Guna format `60123456789` dalam pautan `wa.me` dan `tel:+60…` |
| Butiran akaun bank | *Salam kaut*. Ubah juga `data-salin` pada butang salin (nombor tanpa ruang) |

Kalau anda tukar **tarikh atau masa mula majlis**, ubah `data-majlis-mula` pada `<body>`. Kiraan detik, kalendar dan pautan "Simpan dalam kalendar" semuanya ikut nilai ini. Kalendar dilukis untuk Januari 2027 dalam `script.js` (`binaKalendar(2027, 0)`).

## 2. Lagu & gambar (pilihan)

- **Lagu:** fail di `audio/lagu.mp3` (kini: Dayang Nurfaizah – Nak Dara Rindu). Ganti fail ini untuk tukar lagu. Lagu mula dimainkan bila tetamu menekan cop sampul. Kalau fail tiada, butang muzik tidak dipaparkan.
- **QR salam kaut:** letak gambar QR DuitNow anda di `images/qr-duitnow.png`. Kalau tiada, hanya butiran akaun dipaparkan.
- **Gambar pengantin:** `images/gambar_shah.webp` dan `images/gambar_syaf.webp` (ilustrasi daripada jemputan tunang, dipotong segi empat 600×600). Untuk tukar, ganti fail tersebut dengan gambar segi empat sama. Kalau tiada, monogram "S" dipaparkan.

## 3. Sambung Supabase (untuk RSVP & ucapan)

1. Cipta projek di <https://supabase.com/dashboard>.
2. Buka **SQL Editor**, tampal seluruh kandungan `supabase/schema.sql` dan tekan **Run**.
3. Buka **Project Settings → API Keys**, kemudian salin **Project URL** dan **publishable key** (`sb_publishable_…`) ke `config.js`:
   ```js
   window.SUPABASE_CONFIG = {
     url: 'https://xxxx.supabase.co',
     key: 'sb_publishable_xxxx',
   };
   ```
   ⚠️ **Jangan** guna `service_role` atau secret key. Kunci tersebut memberi akses penuh kepada pangkalan data anda.
4. Buka semula halaman. Borang RSVP sepatutnya sudah aktif.

**Melihat senarai RSVP:** Dashboard → **Table Editor** → jadual `rsvp`. Anda boleh eksport ke CSV dari situ.

**Jumlah tetamu yang hadir:** jalankan arahan ini dalam SQL Editor:
```sql
select count(*) as keluarga, sum(bilangan) as orang from rsvp where hadir;
```

**Keselamatan:** orang awam hanya boleh *menghantar* RSVP dan *membaca* nama serta ucapan yang mempunyai ucapan. Mereka tidak boleh melihat siapa yang hadir, bilangan orang, atau mengubah dan memadam apa-apa.

**Memadam ucapan yang tidak sesuai:** padam baris tersebut di Table Editor.

## 4. Senarai hadiah

1. Dalam **SQL Editor**, jalankan `supabase/hadiah.sql`.
2. (Pilihan) Jalankan `supabase/contoh-hadiah.sql` untuk memasukkan 6 hadiah contoh.
3. Urus senarai di **Table Editor → hadiah**:
   - `nama`: nama hadiah (wajib)
   - `keterangan`: cth. saiz atau warna (pilihan)
   - `pautan`: pautan Shopee atau Lazada, mesti bermula dengan `https://` (pilihan)
   - `susunan`: turutan paparan, nombor kecil dahulu
4. **Lihat siapa menanda apa:** buka **Table Editor → tuntutan_hadiah**. Lajur `hadiah_id` merujuk kepada `id` dalam jadual `hadiah`.
5. **Batalkan tanda** (cth. tetamu tersilap): padam baris tersebut dalam `tuntutan_hadiah`.

Orang awam hanya nampak hadiah yang *sudah ditanda*. Mereka tidak nampak *siapa* yang menanda.

## 5. Hos (Netlify)

1. Pergi ke <https://app.netlify.com/drop>.
2. Seret **seluruh folder** projek ini ke situ.
3. Kongsi pautan yang diberi. Anda boleh menukar nama laman di *Site settings*.

## Ujian

```bash
node --test tests/*.test.js
```
