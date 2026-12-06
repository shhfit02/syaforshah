# Reka Bentuk: Emel Pengesahan RSVP

Tarikh: 7 Disember 2026

## Tujuan
Bila tetamu menghantar RSVP:
- **Tetamu** menerima emel yang menjadi bukti RSVP mereka diterima. Emel itu juga berfungsi sebagai peringatan majlis yang lengkap: ayat warkah penghargaan, doa, dan butiran majlis.
- **Pengantin** menerima notifikasi ringkas setiap kali ada RSVP baru.

Emel dihantar dari **akaun Gmail pengantin sendiri**.

## Matlamat / bukan matlamat
- Matlamat: emel automatik, cantik (maroon & cream), dan dibaca dengan baik di telefon.
- Matlamat: RSVP tetap berjaya walaupun emel gagal dihantar.
- Bukan matlamat: emel peringatan berjadual (contoh H-3), dan suntingan RSVP oleh tetamu.
- Anti-matlamat: Gmail pengantin digunakan untuk menghantar spam. Kata laluan Gmail terdedah di laman. Emel tetamu boleh dibaca orang awam.

## Pendekatan
| | Pendekatan | Untung | Rugi |
|---|---|---|---|
| **A (dipilih)** | Supabase Database Webhook (INSERT `rsvp`) → Edge Function → Gmail SMTP port 465 (App Password) | Rahsia kekal di server. Tiada perubahan pada aliran RSVP sedia ada. Boleh hadkan spam. | Setup di dashboard (2FA, App Password, tampal fungsi, webhook). Gmail SMTP di port 465 tidak disahkan secara rasmi oleh Supabase, jadi perlu diuji. |
| B | EmailJS dari pelayar | Paling mudah | Had percuma ~200 emel/bulan. Kunci awam boleh disalah guna untuk hantar ke sebarang alamat. |

Pengantin memilih A.

Fakta dokumentasi Supabase (7 Dis 2026): port 25 dan 587 disekat untuk Edge Functions, tetapi port 465 tidak. Fungsi boleh dicipta melalui *Deploy a new function → Via Editor* di dashboard.

## Reka bentuk
**Pangkalan data** (`supabase/emel.sql`, idempotent):
- Lajur baru `rsvp.emel text null`, dengan semakan panjang ≤ 254 dan bentuk asas `x@y.z`.
- `grant insert (emel)` kepada anon. **Tiada** `select`, jadi emel tetamu tidak boleh dibaca orang awam.

**Borang:**
- Medan "Emel *(pilihan)*" (`type=email`, `autocomplete=email`).
- `sahkanRsvp` menerima `emel`: kosong → `null`; bentuk tidak sah → ralat "Sila semak alamat emel anda."
- Mesej berjaya menyebut emel pengesahan sedang dihantar jika emel diisi.

**Edge Function `rsvp-emel`:**
- Dipanggil oleh Database Webhook dengan header rahsia `x-rahsia-webhook`. Permintaan tanpa rahsia yang betul ditolak (401). Ini supaya orang luar tidak boleh memanggil URL fungsi untuk menghantar emel.
- Kepada **pengantin**: subjek `RSVP baru: <nama> — Hadir (n orang)` / `— Tidak hadir`. Kandungan: nama, status, bilangan, emel, ucapan. Reply-To ditetapkan kepada emel tetamu jika ada.
- Kepada **tetamu** (jika ada emel):
  - Subjek: `RSVP diterima — Walimatul Urus Shah & Syaf`.
  - Kandungan:
    - Salam dan terima kasih kepada nama tetamu.
    - Status: "Kehadiran anda disahkan: n orang", atau "Kami maklum anda tidak dapat hadir".
    - Butiran majlis: Jumaat, 1 Januari 2027 / 16 Rejab 1448H, 2:00 petang – selesai, dan alamat penuh.
    - Butang Waze, Google Maps dan Tambah ke Google Calendar. Butang hanya untuk yang hadir.
    - Salinan ucapan tetamu (jika ada), hanya untuk yang tidak hadir.
    - Warkah penghargaan, doa (Arab + maksud), dan tandatangan "Shah & Syaf".
    - Pautan kembali ke jemputan.
- Anti-spam: maksimum 3 emel kepada alamat yang sama dalam 24 jam, dan maksimum 60 emel tetamu sejam. Jika had dilepasi, emel tetamu dilangkau tetapi pengantin tetap dimaklumkan. Kiraan dibuat dengan membaca jadual `rsvp` (service role, di server sahaja).
- Semua teks daripada tetamu di-*escape* sebelum masuk HTML emel. Baris baru dibuang daripada subjek.
- Rahsia (Supabase → Edge Functions → Secrets):
  - `GMAIL_USER`
  - `GMAIL_APP_PASSWORD`
  - `RAHSIA_WEBHOOK`
  - `EMEL_PENGANTIN` (pilihan, lalai = `GMAIL_USER`)
  - `PAUTAN_JEMPUTAN` (URL laman)
- Kandungan emel dibina oleh fungsi tulen dalam `supabase/functions/rsvp-emel/emel.js` dan diuji dengan `node --test`. `index.ts` hanya mengendalikan HTTP, had, dan SMTP (`npm:nodemailer`, port 465, `secure: true`).

**Panduan (README):** langkah-langkah untuk:
1. Hidupkan 2FA Gmail dan cipta App Password.
2. Jalankan `emel.sql`.
3. Cipta fungsi melalui editor dashboard (dua fail) dan matikan "Verify JWT".
4. Masukkan rahsia.
5. Cipta Database Webhook (jadual `rsvp`, INSERT, header `x-rahsia-webhook`).
6. Uji dengan satu RSVP.

## Diserahkan kepada pembina
- Gaya HTML emel (inline CSS, jadual, lebar maksimum ~560px).
- Teks tepat bagi mesej status.
