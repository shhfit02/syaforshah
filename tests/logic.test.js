const test = require('node:test');
const assert = require('node:assert/strict');
const { kiraBaki, binaKalendar, sahkanRsvp, pautanKalendarGoogle, sahkanTuntutan, pautanSelamat, pilihIkon, tarikhRingkas } = require('../logic.js');

test('tarikhRingkas: tarikh dalam waktu Malaysia (UTC+8), bulan Melayu', () => {
  assert.equal(tarikhRingkas('2026-12-06T16:28:04.570903+00:00'), '7 Dis 2026');
  assert.equal(tarikhRingkas('2026-12-06T15:59:59Z'), '6 Dis 2026');
  assert.equal(tarikhRingkas('2027-08-01T00:00:00+08:00'), '1 Ogo 2027');
});

test('tarikhRingkas: input tidak sah => rentetan kosong', () => {
  assert.equal(tarikhRingkas(null), '');
  assert.equal(tarikhRingkas('bukan tarikh'), '');
});

const MAJLIS = Date.parse('2027-01-01T14:00:00+08:00');

test('kiraBaki: pecahkan baki masa kepada hari, jam, minit, saat', () => {
  const kini = Date.parse('2026-12-31T12:59:59+08:00');
  assert.deepEqual(kiraBaki(MAJLIS, kini), { hari: 1, jam: 1, minit: 0, saat: 1, tamat: false });
});

test('kiraBaki: selepas waktu majlis, semua sifar dan tamat', () => {
  assert.deepEqual(kiraBaki(MAJLIS, MAJLIS + 1000), { hari: 0, jam: 0, minit: 0, saat: 0, tamat: true });
});

test('binaKalendar: Januari 2027 bermula Jumaat (minggu bermula Isnin)', () => {
  const sel = binaKalendar(2027, 0);
  assert.deepEqual(sel.slice(0, 5), [null, null, null, null, 1]);
  assert.equal(sel.length, 35);
  assert.equal(sel[34], 31);
});

test('sahkanRsvp: buang ruang dan tukar bilangan kepada nombor', () => {
  assert.deepEqual(
    sahkanRsvp({ nama: '  Ali  ', hadir: true, bilangan: '3', ucapan: '  Tahniah  ' }),
    { ok: true, data: { nama: 'Ali', hadir: true, bilangan: 3, ucapan: 'Tahniah' } }
  );
});

test('sahkanRsvp: tidak hadir => bilangan 0, ucapan kosong => null', () => {
  assert.deepEqual(
    sahkanRsvp({ nama: 'Ali', hadir: false, bilangan: 5, ucapan: '' }),
    { ok: true, data: { nama: 'Ali', hadir: false, bilangan: 0, ucapan: null } }
  );
});

test('sahkanRsvp: nama kosong ditolak', () => {
  const r = sahkanRsvp({ nama: '   ', hadir: true, bilangan: 1, ucapan: '' });
  assert.equal(r.ok, false);
  assert.match(r.ralat, /nama/i);
});

test('sahkanRsvp: nama melebihi 80 aksara ditolak', () => {
  assert.equal(sahkanRsvp({ nama: 'a'.repeat(81), hadir: true, bilangan: 1, ucapan: '' }).ok, false);
});

test('sahkanRsvp: bilangan di luar 1–10 ditolak bila hadir', () => {
  assert.equal(sahkanRsvp({ nama: 'Ali', hadir: true, bilangan: 0, ucapan: '' }).ok, false);
  assert.equal(sahkanRsvp({ nama: 'Ali', hadir: true, bilangan: 11, ucapan: '' }).ok, false);
});

test('sahkanRsvp: ucapan melebihi 500 aksara ditolak', () => {
  assert.equal(sahkanRsvp({ nama: 'Ali', hadir: true, bilangan: 1, ucapan: 'a'.repeat(501) }).ok, false);
});

test('sahkanRsvp: hadir mesti dipilih (boolean)', () => {
  assert.equal(sahkanRsvp({ nama: 'Ali', hadir: undefined, bilangan: 1, ucapan: '' }).ok, false);
});

test('sahkanRsvp: emel dibuang ruang dan disimpan', () => {
  const r = sahkanRsvp({ nama: 'Ali', hadir: true, bilangan: 2, ucapan: '', emel: '  Ali.Abu@Contoh.com.my ' });
  assert.equal(r.ok, true);
  assert.equal(r.data.emel, 'Ali.Abu@Contoh.com.my');
});

test('sahkanRsvp: emel kosong => tiada medan emel dihantar', () => {
  const r = sahkanRsvp({ nama: 'Ali', hadir: true, bilangan: 2, ucapan: '', emel: '   ' });
  assert.equal(r.ok, true);
  assert.equal('emel' in r.data, false);
});

test('sahkanRsvp: emel tidak sah ditolak', () => {
  for (const emel of ['ali', 'ali@', 'ali@contoh', '@contoh.com', 'ali @contoh.com', 'a@b.c\nBcc:x@y.z', 'a'.repeat(250) + '@x.com']) {
    const r = sahkanRsvp({ nama: 'Ali', hadir: true, bilangan: 1, ucapan: '', emel });
    assert.equal(r.ok, false, emel);
    assert.match(r.ralat, /emel/i);
  }
});

test('pautanKalendarGoogle: tarikh dalam UTC dan teks dikod', () => {
  const url = pautanKalendarGoogle({
    tajuk: 'Walimatul Urus Shah & Syaf',
    mulaIso: '2027-01-01T14:00:00+08:00',
    tamatIso: '2027-01-01T18:00:00+08:00',
    lokasi: 'X',
    butiran: 'Y',
  });
  assert.ok(url.startsWith('https://calendar.google.com/calendar/render?action=TEMPLATE'));
  assert.ok(url.includes('dates=20270101T060000Z%2F20270101T100000Z'), url);
  assert.ok(url.includes('text=Walimatul%20Urus%20Shah%20%26%20Syaf'), url);
});

test('sahkanTuntutan: buang ruang pada nama', () => {
  assert.deepEqual(sahkanTuntutan({ nama: '  Mak Long  ' }), { ok: true, data: { nama: 'Mak Long' } });
});

test('sahkanTuntutan: nama kosong atau lebih 80 aksara ditolak', () => {
  const kosong = sahkanTuntutan({ nama: '  ' });
  assert.equal(kosong.ok, false);
  assert.match(kosong.ralat, /nama/i);
  assert.equal(sahkanTuntutan({ nama: 'a'.repeat(81) }).ok, false);
});

test('pautanSelamat: hanya http/https diterima', () => {
  assert.equal(pautanSelamat('https://shopee.com.my/produk?id=1'), 'https://shopee.com.my/produk?id=1');
  assert.equal(pautanSelamat('http://contoh.my'), 'http://contoh.my/');
  assert.equal(pautanSelamat('javascript:alert(1)'), null);
  assert.equal(pautanSelamat('shopee.com.my'), null);
  assert.equal(pautanSelamat(''), null);
  assert.equal(pautanSelamat(null), null);
});

test('pilihIkon: padankan hadiah contoh dengan ikon', () => {
  assert.equal(pilihIkon('Periuk nasi elektrik'), 'periuk');
  assert.equal(pilihIkon('Set cadar saiz king'), 'katil');
  assert.equal(pilihIkon('Set pinggan mangkuk'), 'pinggan');
  assert.equal(pilihIkon('Pembancuh (blender)'), 'blender');
  assert.equal(pilihIkon('Seterika wap'), 'seterika');
  assert.equal(pilihIkon('Set tuala mandi'), 'tuala');
});

test('pilihIkon: kata kunci lain & huruf besar/kecil', () => {
  assert.equal(pilihIkon('AIR FRYER Philips'), 'airfryer');
  assert.equal(pilihIkon('Kipas berdiri'), 'kipas');
  assert.equal(pilihIkon('Cerek elektrik'), 'cerek');
  assert.equal(pilihIkon('Steam iron'), 'seterika');
  assert.equal(pilihIkon('Vacuum cleaner'), 'vakum');
  assert.equal(pilihIkon('Rice cooker'), 'periuk');
});

test('pilihIkon: microwave / ketuhar', () => {
  assert.equal(pilihIkon('Microwave'), 'microwave');
  assert.equal(pilihIkon('Ketuhar gelombang mikro'), 'microwave');
  assert.equal(pilihIkon('Microwave oven Panasonic 25L'), 'microwave');
  assert.equal(pilihIkon('Set cadar saiz queen'), 'katil');
});

test('pilihIkon: tiada padanan => kotak hadiah (kata kunci mesti perkataan penuh)', () => {
  assert.equal(pilihIkon('Jam dinding'), 'hadiah');
  assert.equal(pilihIkon('Environment kit'), 'hadiah'); // "iron" dalam "Environment" tidak dikira
  assert.equal(pilihIkon('Jagung bakar'), 'hadiah');    // "jag" dalam "Jagung" tidak dikira
  assert.equal(pilihIkon(''), 'hadiah');
  assert.equal(pilihIkon(null), 'hadiah');
});
