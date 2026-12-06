# Jemputan Kahwin Shah & Syaf — Pelan Pembinaan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Halaman web jemputan kahwin maroon & cream, mengikut gaya jemputan tunang, dengan RSVP dan ucapan dalam Supabase.

**Architecture:** Laman statik tanpa build. Semua skrip ialah skrip klasik (bukan ES module), jadi `index.html` boleh dibuka terus dari `file://`. Logik tulen diletak dalam `logic.js`. Fail ini dieksport ke `window.Jemputan` di pelayar dan ke `module.exports` di Node supaya boleh diuji dengan `node --test`.

**Tech Stack:** HTML/CSS/JS biasa, `@supabase/supabase-js@2` (UMD daripada jsDelivr, `window.supabase`), Google Fonts (Cormorant Garamond, Montserrat, Amiri), Node 24 `node:test` untuk ujian.

**Spec:** `docs/superpowers/specs/2026-12-06-jemputan-kahwin-design.md`

## Global Constraints
- Tarikh/masa majlis: `2027-01-01T14:00:00+08:00` (Jumaat)
- Warna: kertas `#FAF3E8`, cream gelap `#F1E4D0`, maroon `#6B1E2E`, maroon gelap `#4A1220`, maroon lembut `#8E3B4A`, emas `#C5A27A`/`#A6845A`, latar desktop `#2A0D14`→`#12060A`
- RSVP: nama 1–80 aksara; bilangan 1–10 jika hadir, 0 jika tidak; ucapan ≤ 500 aksara atau null
- Semua maklumat contoh ditanda `<!-- TUKAR -->` (HTML) atau `// TUKAR` (JS)
- Teks antara muka dalam Bahasa Melayu
- Folder ini bukan repo git, jadi tiada langkah commit

## Review Focus
1. **Ucapan berisi HTML/skrip** (`<img onerror=…>`): mesti dipaparkan sebagai teks biasa. Guna `textContent`, jangan sekali-kali `innerHTML` untuk data tetamu.
2. **Tekan "Hantar" dua kali:** butang dimatikan semasa menghantar, jadi hanya satu baris dimasukkan.
3. **Rangkaian/Supabase gagal:** mesej ralat dipaparkan dan isi borang dikekalkan supaya tetamu boleh cuba semula.
4. **Selepas waktu majlis:** kiraan detik tidak memaparkan nombor negatif. `kiraBaki` memulangkan `tamat: true`.
5. **Nama atau ucapan panjang tanpa ruang:** tidak melimpah keluar dari kad (`overflow-wrap: anywhere`).

---

### Task 1: Logik tulen (`logic.js`) + ujian

**Files:**
- Create: `logic.js`
- Test: `tests/logic.test.js`

**Interfaces:**
- Produces (`window.Jemputan` / `module.exports`):
  - `kiraBaki(sasaranMs: number, kiniMs: number) -> {hari, jam, minit, saat: number, tamat: boolean}`
  - `binaKalendar(tahun: number, bulan0: number) -> Array<number|null>`, minggu bermula Isnin, `null` untuk petak kosong di awal
  - `sahkanRsvp(input: {nama, hadir, bilangan, ucapan}) -> {ok: true, data: {nama: string, hadir: boolean, bilangan: number, ucapan: string|null}} | {ok: false, ralat: string}`
  - `pautanKalendarGoogle({tajuk, mulaIso, tamatIso, lokasi, butiran}) -> string`

- [ ] **Step 1: Tulis ujian yang gagal** (`tests/logic.test.js`, `node:test` + `node:assert/strict`)
  - `kiraBaki(Date.parse('2027-01-01T14:00:00+08:00'), Date.parse('2026-12-31T12:59:59+08:00'))` → `{hari:1, jam:1, minit:0, saat:1, tamat:false}`
  - `kiraBaki(t, t + 1000)` → `{hari:0, jam:0, minit:0, saat:0, tamat:true}`
  - `binaKalendar(2027, 0)`: 4 `null` pertama, kemudian `1`. Panjang = 35. `[4] === 1`, `[34] === 31`.
  - `sahkanRsvp({nama:'  Ali  ', hadir:true, bilangan:'3', ucapan:'  Tahniah  '})` → ok, `{nama:'Ali', hadir:true, bilangan:3, ucapan:'Tahniah'}`
  - `sahkanRsvp({nama:'Ali', hadir:false, bilangan:5, ucapan:''})` → ok, `bilangan:0, ucapan:null`
  - `sahkanRsvp({nama:'   ', …})` → `ok:false`, ralat mengandungi `"nama"`
  - nama 81 aksara → `ok:false`. bilangan 0 atau 11 semasa hadir → `ok:false`. ucapan 501 aksara → `ok:false`. `hadir` bukan boolean → `ok:false`
  - `pautanKalendarGoogle({tajuk:'Walimatul Urus Shah & Syaf', mulaIso:'2027-01-01T14:00:00+08:00', tamatIso:'2027-01-01T18:00:00+08:00', lokasi:'X', butiran:'Y'})` mengandungi `dates=20270101T060000Z%2F20270101T100000Z` dan `text=Walimatul%20Urus%20Shah%20%26%20Syaf`

- [ ] **Step 2:** `node --test tests/` → FAIL (modul tiada)
- [ ] **Step 3: Laksana `logic.js`** sebagai IIFE: `(function (root) { …; if (typeof module === 'object' && module.exports) module.exports = api; else root.Jemputan = api; })(typeof window !== 'undefined' ? window : globalThis);`. Pautan Google Calendar: `https://calendar.google.com/calendar/render?action=TEMPLATE&text=…&dates=…&details=…&location=…`, dikod dengan `encodeURIComponent`.
- [ ] **Step 4:** `node --test tests/` → semua PASS

### Task 2: Skema Supabase

**Files:**
- Create: `supabase/schema.sql`

**Interfaces:**
- Produces: jadual `public.rsvp(id bigint identity pk, created_at timestamptz default now(), nama text, hadir boolean, bilangan smallint, ucapan text)` dan fungsi `public.senarai_ucapan() returns table(nama text, ucapan text, created_at timestamptz)`

- [ ] **Step 1: Tulis SQL**
  - `check` constraint yang sama dengan `sahkanRsvp`: `char_length(btrim(nama)) between 1 and 80`; `(hadir and bilangan between 1 and 10) or (not hadir and bilangan = 0)`; `ucapan is null or char_length(ucapan) <= 500`
  - `enable row level security`, `revoke all on public.rsvp from anon, authenticated`, `grant insert on public.rsvp to anon`, polisi `for insert to anon with check (true)` (semakan dilakukan oleh constraint)
  - Fungsi `language sql stable security definer set search_path = ''`, `where ucapan is not null order by created_at desc limit 50`. `revoke execute … from public` dan `grant execute … to anon, authenticated`
  - Indeks `rsvp_created_at_idx` pada `created_at desc`
  - SQL idempotent (`if not exists` / `create or replace` / `drop policy if exists`)
- [ ] **Step 2: Semak** dengan teliti mengikut kemahiran `supabase` dan `supabase-postgres-best-practices`. Tiada Postgres tempatan, jadi SQL ini tidak dijalankan. Nyatakan perkara ini kepada pengguna.

### Task 3: Halaman + gaya (`index.html`, `style.css`)

**Files:**
- Create: `index.html`, `style.css`, `audio/.gitkeep`, `images/.gitkeep`

**Interfaces:**
- Produces (id yang digunakan oleh Task 4): `#sampul`, `#btn-buka`, `#kandungan`, `#lagu` (audio, `src="audio/lagu.m4a"`), `#btn-muzik`, `#cd-hari #cd-jam #cd-minit #cd-saat`, `#cd-tamat`, `#kalendar-grid`, `#btn-kalendar`, `#borang-rsvp` (input `name="nama"`, radio `name="hadir"` value `ya`/`tidak`, select `name="bilangan"` 1–10 dalam `#medan-bilangan`, textarea `name="ucapan" maxlength="500"`), `#rsvp-status`, `#senarai-ucapan`, `#ucapan-kosong`, `.foto-pengantin[data-ganti]` (img; bila `error`, sorok img dan tunjuk lakaran SVG), kelas `.muncul` untuk animasi tatal (ditambah `.kelihatan`)
- Atribut data: `<body data-majlis-mula="2027-01-01T14:00:00+08:00" data-majlis-tamat="2027-01-01T18:00:00+08:00">`

- [ ] **Step 1:** Tulis `index.html` dengan bahagian 1–14 mengikut spec, susunan dan teks sebenar daripada spec. Tag OG (`og:title` "Walimatul Urus • Shah & Syaf", `og:description` "Jumaat, 1 Januari 2027 • Ayer Baloi, Pontian"). Penapis SVG `#lukisan-tangan` (`feTurbulence` + `feDisplacementMap`). Lakaran SVG sebaris untuk cincin, rumah, baju kurung, baju Melayu, daun dan hati.
- [ ] **Step 2:** Tulis `style.css`: bingkai telefon (≤ 460px) di desktop, penuh skrin di telefon (`@media (max-width: 500px)`), animasi sampul, `.muncul`, sasaran sentuh ≥ 44px, `overflow-wrap: anywhere` pada `.ucapan-kad` dan nama.
- [ ] **Step 3:** Semak bahawa HTML tiada ralat struktur: setiap `id` unik (grep), dan semua `TUKAR` ada pada maklumat contoh.

### Task 4: Tingkah laku (`script.js`, `config.js`)

**Files:**
- Create: `script.js`, `config.js`

**Interfaces:**
- Consumes: `window.Jemputan` (Task 1), id daripada Task 3, `window.SUPABASE_CONFIG = { url: '', anonKey: '' }` (`config.js`), `window.supabase` (CDN, mungkin tiada)

- [ ] **Step 1:** Sampul: `#btn-buka` → tambah kelas `terbuka`, cuba `lagu.play()` (abaikan penolakan), buka kunci tatal. Jika `#lagu` mencetus `error`, sorok `#btn-muzik`.
- [ ] **Step 2:** Kiraan detik setiap 1 s guna `kiraBaki`. Bila `tamat`, sorok nombor dan tunjuk `#cd-tamat`.
- [ ] **Step 3:** Kalendar daripada `binaKalendar(2027, 0)`. Hari 1 diberi kelas `hari-majlis` dengan lakaran hati. `#btn-kalendar.href = pautanKalendarGoogle(...)`.
- [ ] **Step 4:** RSVP: jika `config` kosong atau `window.supabase` tiada, matikan borang dan tunjuk "RSVP belum diaktifkan". Jika tidak, semasa `submit`: `sahkanRsvp`, kemudian matikan butang, `insert`, dan jika berjaya, tetapkan semula borang dan tunjuk "Terima kasih". Jika gagal, tunjuk ralat dan kekalkan input. Radio "tidak" menyorok `#medan-bilangan`.
- [ ] **Step 5:** Ucapan: `rpc('senarai_ucapan')` dipaparkan dengan `textContent` sahaja. Senarai dimuat semula selepas hantar berjaya.
- [ ] **Step 6:** `IntersectionObserver` untuk `.muncul` (root ialah bekas tatal).

### Task 5: README + pengesahan

**Files:**
- Create: `README.md`

- [ ] **Step 1:** README (BM): cara tukar maklumat (cari `TUKAR`), letak lagu dan gambar, langkah Supabase (cipta projek, jalankan `supabase/schema.sql`, salin URL + anon key ke `config.js`, lihat RSVP di Table Editor) dan cara hos di Netlify (seret folder).
- [ ] **Step 2:** `node --test tests/` → PASS
- [ ] **Step 3:** Ambil tangkapan skrin dengan Chrome headless pada saiz telefon (412×915) dan desktop (1280×900), sebelum dan selepas sampul dibuka (`?buka=1` membuka sampul secara automatik untuk semakan). Semak secara visual.
- [ ] **Step 4:** Chrome headless `--dump-dom` untuk memastikan kalendar dan kiraan detik diisi (JS berjalan tanpa ralat).
