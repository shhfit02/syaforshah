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

## 5. Emel pengesahan RSVP (Gmail)

Setiap kali RSVP dihantar:
- **Anda** menerima notifikasi "RSVP baru: …".
- **Tetamu** yang mengisi emel menerima pengesahan RSVP, butiran majlis dan warkah penghargaan.

Emel dihantar daripada Gmail anda melalui Supabase Edge Function. Kata laluan Gmail tidak pernah masuk ke laman web. Templat emel ada dalam `supabase/functions/rsvp-emel/emel.js`. Selepas mengubah templat, jalankan `node tools/bina-satu-fail.mjs` untuk menjana semula `supabase/dashboard/rsvp-emel.ts`, kemudian tampal semula di dashboard.

Selagi langkah di bawah belum siap, RSVP tetap berfungsi seperti biasa. Cuma tiada emel dihantar.

**A. Cipta App Password Gmail**
1. Buka <https://myaccount.google.com/security> dan hidupkan **Pengesahan 2 Langkah** (2-Step Verification).
2. Buka <https://myaccount.google.com/apppasswords>. Taip nama `Jemputan`, tekan **Cipta**, dan salin kata laluan 16 aksara yang diberi.

**B. Tambah lajur emel**
1. Dalam **SQL Editor**, jalankan `supabase/emel.sql`.

**C. Cipta fungsi**
1. Pergi ke Dashboard → **Edge Functions** → **Deploy a new function** → **Via Editor**.
2. Namakan fungsi `rsvp-emel`.
3. Buka `supabase/dashboard/rsvp-emel.ts` dan salin **seluruh** isinya (Ctrl+A, Ctrl+C).
4. Dalam editor, padam semua isi `index.ts` dan tampal (Ctrl+V). Fail ini sudah mengandungi templat emel, jadi tiada fail lain perlu ditambah.
5. Tekan **Deploy function**.
6. Dalam tetapan fungsi, **matikan "Verify JWT"** (Enforce JWT verification) dan simpan. Fungsi ini dilindungi oleh kunci rahsia webhook, bukan JWT.

**D. Masukkan rahsia**
Pergi ke **Edge Functions → Secrets** dan tambah:

| Nama | Nilai |
|---|---|
| `GMAIL_USER` | alamat Gmail anda |
| `GMAIL_APP_PASSWORD` | kata laluan 16 aksara dari langkah A |
| `RAHSIA_WEBHOOK` | rentetan rawak yang panjang. Jana dengan `node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"` |
| `EMEL_PENGANTIN` | (pilihan) emel penerima notifikasi. Jika tidak diisi, notifikasi dihantar ke `GMAIL_USER` |
| `PAUTAN_JEMPUTAN` | URL laman jemputan, cth. `https://syaforshah.vercel.app`. Diperlukan untuk gambar bunga dan butang "Buka kad jemputan" dalam emel |

**E. Cipta webhook**
1. Pergi ke **Database → Webhooks** dan tekan **Create a new hook**. Jika diminta, aktifkan webhooks dahulu.
2. Isi tetapan berikut:
   - Nama: `rsvp-emel`
   - Jadual: `rsvp`
   - Events: **Insert** sahaja
   - Jenis: **Supabase Edge Functions** → `rsvp-emel`, kaedah `POST`, timeout `5000`
   - HTTP Headers: tambah `x-rahsia-webhook`, dengan nilai **sama** seperti `RAHSIA_WEBHOOK`
3. Tekan **Create webhook**.

**F. Uji**
1. Isi RSVP di laman menggunakan emel anda sendiri.
2. Semak peti masuk. Pada kali pertama, emel mungkin masuk ke folder **Spam**: tandakan "Bukan spam".
3. Jika tiada emel, semak **Edge Functions → rsvp-emel → Logs**.
4. Padam RSVP ujian di Table Editor selepas selesai.

**Had:**
- Satu alamat emel menerima maksimum 3 emel sehari.
- Jumlah emel tetamu maksimum 60 sejam. Ini supaya Gmail anda tidak boleh disalah guna untuk spam.
- Notifikasi kepada anda tetap dihantar walaupun had dicapai.
- Gmail sendiri menghadkan sekitar 500 emel sehari.

**Pratonton templat:** jalankan `node tools/jana-pratonton-emel.mjs`, kemudian buka `pratonton-emel/index.html` melalui pelayan setempat. Folder ini dijana dan tidak di-commit.

## 6. Hos (Netlify)

1. Pergi ke <https://app.netlify.com/drop>.
2. Seret **seluruh folder** projek ini ke situ.
3. Kongsi pautan yang diberi. Anda boleh menukar nama laman di *Site settings*.

## Ujian

```bash
node --test tests/*.test.js
```
