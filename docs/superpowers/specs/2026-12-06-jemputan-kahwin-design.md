# Reka Bentuk: Jemputan Perkahwinan Online — Shah & Syaf

Tarikh: 6 Disember 2026

## Tujuan
Kad jemputan kahwin dalam bentuk halaman web, dikongsi melalui WhatsApp dan dibuka kebanyakannya di telefon. Ia sambungan kepada jemputan tunang pasangan yang sama (https://syaforsha.netlify.app/). Rasa dan susunannya sama, tetapi dalam warna **maroon & cream**, untuk majlis **perkahwinan**, dan ditambah **RSVP + ucapan** yang disimpan dalam Supabase.

## Maklumat sebenar
Daripada pengguna:
- Pengantin lelaki: **Mohamad Shah Fitri bin Zulkifle**
- Pengantin perempuan: **Ayunie Syafiqah binti Abdul Ajis**
- Tarikh: **Jumaat, 1 Januari 2027**. Majlis bermula **2:00 petang**.

Daripada jemputan tunang:
- Shah: putera kedua kepada **Zulkifle & Badariah**, Instagram @chaapitri
- Syaf: puteri bongsu kepada **Abdul Ajis & Saenap**, Instagram @sy4f1q4hh_
- Gelaran pasangan: **Shah & Syaf**, hashtag **#SYAFORSHAH**

## Maklumat contoh (ditanda `<!-- TUKAR -->` dalam HTML)
- **Tempat:** alamat kediaman pihak perempuan daripada jemputan tunang (TL 11, No 4, Kampung Parit Haji Salleh, Ayer Baloi, Pontian, Johor), sebagai andaian
- Aturcara dan waktu tamat
- Nombor telefon untuk dihubungi
- Warna panduan pakaian
- Fail lagu dan gambar pengantin

## Rujukan reka bentuk: jemputan tunang (dikaji daripada kod sumbernya)
- **Bingkai telefon:** di desktop, kandungan diletak dalam "bingkai telefon" (maks. 460px, bucu bulat) di atas latar gelap. Di telefon, kandungan memenuhi skrin.
- **Pembukaan sampul surat:** sampul dengan cop lilin berbentuk hati. Bila ditekan, kepak sampul terbuka, muzik bermula dan jemputan dipaparkan.
- **Gaya "lukisan tangan":** ilustrasi SVG garisan halus (cincin, pasangan, rumah, daun, anak panah, baju) yang diberi penapis SVG `feTurbulence` supaya garisannya nampak seperti dilukis dengan pen.
- **Kertas dan dakwat:** latar kertas cream vintaj, dakwat biru, aksen emas dan sentuhan merah untuk hati.
- **Fon:** Cormorant Garamond (tajuk dan nama), Montserrat (teks kecil) dan Amiri (Bismillah).
- **Aliran:** Bismillah, tajuk, nama, tarikh, ayat dan "Skroll ke bawah". Diikuti kad polaroid, profil pasangan, kiraan detik, kalendar bulan dengan hati pada tarikh majlis, lokasi dengan lakaran rumah serta butang Maps dan Waze, aturcara (garis masa), panduan pakaian, warkah penghargaan dan footer.
- **Lain-lain:** pemain muzik terapung, dan elemen yang muncul perlahan-lahan semasa menatal.

## Matlamat
- Rasa yang sama dengan jemputan tunang, jadi kedua-duanya nampak sepasang, tetapi ditukar ke **dakwat maroon pada kertas cream** dengan aksen emas
- Kandungan untuk majlis perkahwinan, termasuk ayat jemputan rasmi daripada ibu bapa
- RSVP dan ucapan disimpan dalam Supabase, dan ucapan dipaparkan di halaman
- Mesra telefon terlebih dahulu

## Bukan matlamat
- Halaman admin. RSVP dilihat melalui Supabase Dashboard.
- Salam kaut / hadiah dan galeri foto (boleh ditambah kemudian)
- Captcha atau sekatan spam
- Menyalin kod jemputan tunang. Semuanya dibina semula. Hanya rasa dan susunannya yang diikut.

## Anti-matlamat
- Maklumat RSVP tetamu boleh dibaca oleh orang awam
- Halaman rosak jika Supabase belum disambung, atau jika fail lagu atau gambar belum ada
- Teks terlalu kecil atau butang sukar ditekan di telefon

## Pendekatan
- **A. Halaman sahaja + RSVP melalui WhatsApp:** ringkas, tetapi tiada senarai yang teratur.
- **B. Halaman + borang RSVP/ucapan dalam Supabase:** ✅ **dipilih oleh pengguna.**

## Reka bentuk

### Teknologi
HTML, CSS dan JavaScript biasa, tanpa langkah build, sama seperti jemputan tunang. `supabase-js` dimuat melalui CDN.

### Fail
```
index.html          kandungan + SVG lukisan tangan + bahagian bertanda TUKAR
style.css           tema maroon & cream
script.js           sampul, muzik, kiraan detik, kalendar, RSVP, ucapan, animasi tatal
config.js           SUPABASE_URL & SUPABASE_ANON_KEY (kosong sebagai contoh)
audio/              (kosong, pengguna letak lagu sendiri, cth. lagu.m4a)
images/             (kosong, pengguna boleh letak gambar_shah.png & gambar_syaf.png)
supabase/schema.sql jadual, RLS, fungsi ucapan awam
README.md           cara tukar maklumat, sambung Supabase & hos (Bahasa Melayu)
```

### Bahagian halaman (atas ke bawah)
1. **Sampul:** "Kepada: Tetamu yang dihormati", "Shah & Syaf" dan cop lilin hati berwarna maroon. Bila dibuka, muzik bermula jika fail lagu ada.
2. **Hero:** Bismillah, "WALIMATUL URUS", Shah & Syaf, "JUMAAT, 1 JANUARI 2027", ayat pendek dan "Skroll ke bawah".
3. **Jemputan rasmi:** "Assalamualaikum w.b.t. dan Salam Sejahtera". Ayat jemputan daripada **Abdul Ajis & Saenap** (andaian: majlis pihak perempuan) untuk meraikan perkahwinan puteri mereka dengan pasangannya, diikuti nama penuh kedua-dua pengantin.
4. **Pasangan:** dua kad profil dengan nama penuh, "putera kedua / puteri bongsu kepada…" dan Instagram. Lakaran wajah SVG digunakan sebagai ganti jika gambar belum ada.
5. **Kiraan detik** ke 2027-01-01T14:00:00+08:00. Selepas waktu itu, papar "Majlis sedang/telah berlangsung".
6. **Kalendar Januari 2027** dengan lakaran hati pada 1 hb dan butang "Simpan ke Kalendar" (pautan Google Calendar).
7. **Lokasi:** lakaran rumah, nama dan alamat tempat, serta butang Google Maps dan Waze.
8. **Aturcara** (contoh): 2:00 ptg ketibaan tetamu & jamuan, 3:00 ptg ketibaan pengantin, 3:30 ptg acara bersanding / makan beradab, 6:00 ptg majlis bersurai.
9. **Panduan pakaian:** lakaran baju kurung dan baju Melayu dengan swatch warna (contoh: maroon & cream).
10. **RSVP:** nama, hadir/tidak, bilangan orang (1–10, disorok jika tidak hadir) dan ucapan (pilihan, ≤ 500 aksara). Butang "Hantar". Mesej terima kasih dipaparkan selepas dihantar.
11. **Ucapan tetamu:** kad ucapan terkini (nama + ucapan), boleh ditatal.
12. **Hubungi:** dua nombor contoh dengan butang WhatsApp dan panggilan.
13. **Warkah penghargaan + doa:** "Barakallahu lakuma wa baraka 'alaikuma wa jama'a bainakuma fi khair".
14. **Footer:** "Hak Cipta Terpelihara Dengan Cinta © 2027 • #SYAFORSHAH"

Pemain muzik terapung (main/jeda) dan animasi muncul semasa menatal, seperti jemputan tunang. Tag Open Graph diletak untuk pratonton WhatsApp.

### Warna
- Kertas cream `#FAF3E8`
- Cream gelap `#F1E4D0`
- Dakwat maroon `#6B1E2E`
- Maroon gelap `#4A1220`
- Maroon lembut `#8E3B4A`
- Emas `#C5A27A` / `#A6845A`
- Latar desktop: maroon hampir hitam dengan cahaya jejari (`#2A0D14` hingga `#12060A`)

### Data (Supabase)
- Jadual `rsvp` mengandungi `id`, `created_at`, `nama` (1–80), `hadir` (boolean), `bilangan` (0–10; 0 jika tidak hadir, ≥ 1 jika hadir) dan `ucapan` (≤ 500, boleh null).
- RLS dihidupkan, dengan `grant` yang jelas. Sejak 30 Okt 2026, jadual baru tidak lagi didedahkan secara automatik kepada Data API.
- `anon` boleh **INSERT** lajur `nama, hadir, bilangan, ucapan` sahaja.
- `anon` boleh **SELECT** lajur `nama, ucapan, created_at` sahaja, dan polisi RLS mengehadkannya kepada baris yang ada ucapan (`ucapan is not null`). `hadir` dan `bilangan` tidak boleh dibaca oleh orang awam. Pelayar mengambil 50 ucapan terkini.
- Fungsi `security definer` sengaja tidak digunakan, kerana fungsi seperti itu dalam `public` boleh dipanggil oleh semua peranan.
- Tiada nombor telefon tetamu disimpan.

### Bila sesuatu belum ada
- **`config.js` kosong:** halaman dipaparkan penuh, borang menunjukkan "RSVP belum diaktifkan" dan bahagian ucapan kosong dengan kemas.
- **Fail lagu tiada:** butang muzik disorok, tiada ralat.
- **Gambar tiada:** lakaran SVG dipaparkan.

### Had
- Supabase MCP belum diberi kebenaran dalam sesi ini, jadi SQL diberi sebagai fail untuk dijalankan dalam SQL Editor.
- Hosting dipilih oleh pengguna (cth. Netlify, sama seperti jemputan tunang).

## Diserahkan kepada pembina
Bentuk tepat setiap lakaran SVG, perincian animasi dan jarak antara bahagian, selagi ia mengikut rasa jemputan tunang dan tema maroon & cream.

---

## Tambahan 1 (6 Dis 2026): bunga, salam kaut, senarai hadiah

Diluluskan oleh pengguna.

### Bunga
- Lakaran bunga ros, daun dan putik dengan garisan halus. Ros dalam warna maroon, daun dalam warna emas, dan semuanya diberi penapis `lukisan-tangan`.
- Hero: gubahan besar di sudut kiri atas dan kanan bawah.
- Bahagian lain: setangkai kecil di sudut, berselang kiri dan kanan. Bunga tidak boleh menutup tajuk.

### Salam kaut (QR)
- Gambar `images/qr-duitnow.png`. Jika gambar tiada, bingkai QR disorok dan hanya butiran akaun dipaparkan.
- Nama bank, nama pemilik dan nombor akaun ditanda `TUKAR`. Butang **Salin nombor akaun** menyalin nombor ke papan klip.

### Senarai hadiah
- Tetamu menanda hadiah, dan hadiah diserahkan semasa majlis.
- Jadual `hadiah (id, created_at, nama ≤120, keterangan ≤300, pautan http(s), susunan)` diurus oleh pengantin melalui Table Editor. `anon` boleh SELECT `id, nama, keterangan, pautan, susunan` sahaja.
- Jadual `tuntutan_hadiah (id, created_at, hadiah_id UNIQUE → hadiah, nama 1–80)`. `anon` boleh INSERT `hadiah_id, nama`, dan SELECT `hadiah_id` **sahaja**, jadi nama penanda kekal peribadi. Kekangan UNIQUE memastikan hanya penanda pertama yang berjaya (kod `23505` → "baru sahaja ditanda oleh tetamu lain").
- Tetamu tidak boleh membatalkan tanda. Pembatalan dibuat oleh pengantin di Table Editor.
- Pautan hanya dipaparkan jika ia bermula dengan `http://` atau `https://`.
- Hadiah contoh disediakan dalam `supabase/contoh-hadiah.sql` (pilihan, hanya dimasukkan jika jadual kosong).
- Susunan halaman: … RSVP, Ucapan, Salam kaut, Senarai hadiah, Hubungi, Warkah.

## Kemas kini (6 Dis 2026): data daripada kad jemputan fizikal
- Penjemput: **Sae'nap binti Songkono (Lin Ajis)**, balu Allahyarham Abdul Ajis bin Jasman, & **Mohamad Shah Iqbal bin Abdul Ajis**. Bapa pengantin perempuan telah meninggal dunia, jadi semua sebutan "Abdul Ajis" sebagai penjemput atau kenalan dibuang.
- Tarikh Hijrah: 16 Rejab 1448H.
- Masa: 2:00 petang – selesai.
- Alamat: Tiang Lampu 11, No 4, Kampung Parit Haji Salleh, 82100 Ayer Baloi, Pontian, Johor.
- Aturcara: jamuan makan bermula 2:00 ptg, ketibaan pengantin 3:00 ptg.
- Hubungi: Lin Ajis 019 799 9201, Iqbal 013 705 2952, Ayunie 019 520 3143.
- Keputusan pembina: `data-majlis-tamat` dikekalkan 18:00 untuk acara "Simpan dalam kalendar" sahaja, kerana kad menyatakan "selesai". Iqbal dilabel "Keluarga pengantin perempuan" kerana hubungannya (abang atau adik) tidak dinyatakan.
