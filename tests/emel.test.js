const test = require('node:test');
const assert = require('node:assert/strict');

let E;
test.before(async () => { E = await import('../supabase/functions/rsvp-emel/emel.js'); });

const HADIR = { nama: 'Keluarga Ali', hadir: true, bilangan: 3, ucapan: 'Selamat pengantin baru!', emel: 'ali@contoh.com', created_at: '2026-12-07T04:30:00Z' };
const TIDAK = { nama: 'Aminah', hadir: false, bilangan: 0, ucapan: null, emel: 'aminah@contoh.com', created_at: '2026-12-07T04:30:00Z' };
const PAUTAN = 'https://jemputan.contoh.com';

test('emel tetamu: subjek ikut kehadiran', () => {
  assert.equal(E.binaEmelTetamu(HADIR, PAUTAN).subjek, 'Pengesahan Kehadiran — Walimatul Urus Shah & Syaf');
  assert.equal(E.binaEmelTetamu(TIDAK, PAUTAN).subjek, 'Maklum Balas Kehadiran — Walimatul Urus Shah & Syaf');
});

test('emel tetamu: tiada perkataan RSVP', () => {
  for (const r of [HADIR, TIDAK]) {
    const e = E.binaEmelTetamu(r, PAUTAN);
    assert.doesNotMatch(e.subjek + e.html + e.teks, /RSVP/);
  }
});

test('emel tetamu: gambar bunga JPG dari laman, dengan saiz tetap', () => {
  const { html } = E.binaEmelTetamu(HADIR, PAUTAN + '/');
  assert.match(html, /<img src="https:\/\/jemputan\.contoh\.com\/images\/emel-bunga\.jpg" width="360" height="\d+"/);
  assert.doesNotMatch(E.binaEmelTetamu(HADIR, '').html, /<img/);
});

test('emel tetamu hadir: status, bilangan dan butiran majlis', () => {
  const { html, teks } = E.binaEmelTetamu(HADIR, PAUTAN);
  for (const s of [html, teks]) {
    assert.match(s, /Keluarga Ali/);
    assert.match(s, /Kehadiran disahkan/);
    assert.match(s, /3 orang/);
    assert.match(s, /Jumaat, 1 Januari 2027/);
    assert.match(s, /16 Rejab 1448H/);
    assert.match(s, /2:00 petang/);
    assert.match(s, /82100 Ayer Baloi, Pontian, Johor/);
  }
});

test('emel tetamu hadir: butang Waze, Google Maps dan kalendar', () => {
  const { html } = E.binaEmelTetamu(HADIR, PAUTAN);
  assert.match(html, /https:\/\/waze\.com\/ul\?/);
  assert.match(html, /https:\/\/www\.google\.com\/maps\/search\//);
  assert.match(html, /https:\/\/calendar\.google\.com\/calendar\/render\?action=TEMPLATE/);
  assert.match(html, /20270101T060000Z%2F20270101T100000Z/);
});

test('emel tetamu hadir: Waze & Google Maps guna koordinat tepat majlis', () => {
  const { html, teks } = E.binaEmelTetamu(HADIR, PAUTAN);
  for (const s of [html, teks]) {
    assert.match(s, /https:\/\/waze\.com\/ul\?ll=1\.644273,103\.302562&(amp;)?navigate=yes/);
    assert.match(s, /https:\/\/www\.google\.com\/maps\/search\/\?api=1&(amp;)?query=1\.644273,103\.302562/);
  }
});

test('emel tetamu: warkah, doa dan tandatangan', () => {
  for (const r of [HADIR, TIDAK]) {
    const { html, teks } = E.binaEmelTetamu(r, PAUTAN);
    for (const s of [html, teks]) {
      assert.match(s, new RegExp('Buat ' + r.nama + ' yang kami kasihi'));
      assert.match(s, /بَارَكَ ٱللَّٰهُ لَكُمَا/);
      assert.match(s, /Semoga Allah memberkati kamu berdua/);
      assert.match(s, /Dengan penuh kasih/);
      assert.match(s, /Shah & Syaf|Shah &amp; Syaf/);
    }
  }
});

test('emel tetamu: gambar pasangan di antara "Dengan penuh kasih" dan tandatangan', () => {
  const { html } = E.binaEmelTetamu(HADIR, PAUTAN);
  const penutup = html.indexOf('Dengan penuh kasih');
  const gambar = html.indexOf('<img src="https://jemputan.contoh.com/images/emel-pasangan.jpg" width="220" height="100" alt="Shah &amp; Syaf"');
  const tandatangan = html.lastIndexOf('Shah &amp; Syaf</td>');
  assert.ok(penutup > 0 && gambar > penutup && tandatangan > gambar, JSON.stringify({ penutup, gambar, tandatangan }));
});

test('emel tetamu: warkah ikut kehadiran', () => {
  const hadir = E.binaEmelTetamu(HADIR, PAUTAN).teks;
  const tidak = E.binaEmelTetamu(TIDAK, PAUTAN).teks;
  assert.match(hadir, /Kehadiran anda bukan sekadar memenuhi majlis/);
  assert.doesNotMatch(hadir, /Jarak tidak pernah mengurangkan erti sebuah restu/);
  assert.match(tidak, /Jarak tidak pernah mengurangkan erti sebuah restu/);
  assert.doesNotMatch(tidak, /Kehadiran anda bukan sekadar memenuhi majlis/);
});

test('emel tetamu tidak hadir: status lain, tiada butang navigasi', () => {
  const { html } = E.binaEmelTetamu(TIDAK, PAUTAN);
  assert.match(html, /Tidak dapat hadir/);
  assert.doesNotMatch(html, /Kehadiran disahkan/);
  assert.doesNotMatch(html, /waze\.com/);
  assert.doesNotMatch(html, /calendar\.google\.com/);
  assert.match(html, /Jumaat, 1 Januari 2027/);
});

test('emel tetamu hadir: ucapan tidak dipaparkan', () => {
  const { html, teks } = E.binaEmelTetamu(HADIR, PAUTAN);
  for (const s of [html, teks]) {
    assert.doesNotMatch(s, /Selamat pengantin baru!/);
    assert.doesNotMatch(s, /Ucapan anda/);
  }
});

test('emel tetamu tidak hadir: ucapan dipaparkan hanya jika ada', () => {
  const { html, teks } = E.binaEmelTetamu({ ...TIDAK, ucapan: 'Maaf tak dapat datang, tahniah!' }, PAUTAN);
  for (const s of [html, teks]) assert.match(s, /Maaf tak dapat datang, tahniah!/);
  assert.doesNotMatch(E.binaEmelTetamu(TIDAK, PAUTAN).html, /Ucapan anda/);
});

test('emel tetamu: teks tetamu di-escape dalam HTML', () => {
  const jahat = { ...TIDAK, nama: '<script>x</script>', ucapan: '<img src=x onerror=alert(1)> & "petik"' };
  const { html } = E.binaEmelTetamu(jahat, PAUTAN);
  assert.doesNotMatch(html, /<script>/);
  assert.doesNotMatch(html, /<img src=x/);
  assert.match(html, /&lt;script&gt;x&lt;\/script&gt;/);
  assert.match(html, /&amp; &quot;petik&quot;/);
});

test('emel tetamu: pautan kembali ke jemputan hanya jika diberi', () => {
  assert.match(E.binaEmelTetamu(HADIR, PAUTAN).html, /href="https:\/\/jemputan\.contoh\.com"/);
  assert.doesNotMatch(E.binaEmelTetamu(HADIR, '').html, /Buka kad jemputan/);
});

test('emel pengantin: subjek ikut kehadiran', () => {
  assert.equal(E.binaEmelPengantin(HADIR).subjek, 'RSVP baru: Keluarga Ali — Hadir (3 orang)');
  assert.equal(E.binaEmelPengantin(TIDAK).subjek, 'RSVP baru: Aminah — Tidak hadir');
});

test('emel pengantin: baris baru dibuang daripada subjek', () => {
  const { subjek } = E.binaEmelPengantin({ ...HADIR, nama: 'Ali\r\nBcc: orang@lain.com' });
  assert.doesNotMatch(subjek, /[\r\n]/);
});

test('emel pengantin: butiran lengkap dan di-escape', () => {
  const { html, teks } = E.binaEmelPengantin({ ...HADIR, ucapan: '<b>tahniah</b>' });
  assert.match(html, /Keluarga Ali/);
  assert.match(html, /ali@contoh\.com/);
  assert.match(html, /&lt;b&gt;tahniah&lt;\/b&gt;/);
  assert.match(teks, /Bilangan: 3/);
});

test('emel pengantin: tetamu tanpa emel ditanda', () => {
  assert.match(E.binaEmelPengantin({ ...HADIR, emel: null }).teks, /Emel: \(tiada\)/);
});

test('had spam: maksimum 3 sehari untuk satu alamat, 60 sejam untuk semua', () => {
  assert.equal(E.bolehEmelTetamu(1, 1), true);
  assert.equal(E.bolehEmelTetamu(3, 60), true);
  assert.equal(E.bolehEmelTetamu(4, 1), false);
  assert.equal(E.bolehEmelTetamu(1, 61), false);
});

test('supabase/dashboard/rsvp-emel.ts sepadan dengan sumber (jalankan: node tools/bina-satu-fail.mjs)', async () => {
  const fs = require('node:fs');
  const { binaSatuFail, SASARAN } = await import('../tools/bina-satu-fail.mjs');
  const fail = fs.readFileSync(SASARAN, 'utf8').replace(/\r\n/g, '\n');
  assert.equal(fail, binaSatuFail());
});
