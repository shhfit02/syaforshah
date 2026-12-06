/* Logik tulen jemputan: boleh diuji dengan Node, digunakan oleh script.js di pelayar. */
(function (root) {
  'use strict';

  var SAAT = 1000, MINIT = 60 * SAAT, JAM = 60 * MINIT, HARI = 24 * JAM;

  function kiraBaki(sasaranMs, kiniMs) {
    var beza = sasaranMs - kiniMs;
    if (beza <= 0) return { hari: 0, jam: 0, minit: 0, saat: 0, tamat: true };
    return {
      hari: Math.floor(beza / HARI),
      jam: Math.floor((beza % HARI) / JAM),
      minit: Math.floor((beza % JAM) / MINIT),
      saat: Math.floor((beza % MINIT) / SAAT),
      tamat: false,
    };
  }

  // Minggu bermula Isnin. Petak kosong = null, dipadankan kepada minggu penuh.
  function binaKalendar(tahun, bulan0) {
    var hariPertama = new Date(Date.UTC(tahun, bulan0, 1)).getUTCDay(); // 0 = Ahad
    var kosongAwal = (hariPertama + 6) % 7;
    var jumlahHari = new Date(Date.UTC(tahun, bulan0 + 1, 0)).getUTCDate();
    var sel = [];
    for (var i = 0; i < kosongAwal; i++) sel.push(null);
    for (var h = 1; h <= jumlahHari; h++) sel.push(h);
    while (sel.length % 7 !== 0) sel.push(null);
    return sel;
  }

  function sahkanRsvp(input) {
    var nama = String(input.nama == null ? '' : input.nama).trim();
    if (nama.length < 1) return { ok: false, ralat: 'Sila isi nama anda.' };
    if (nama.length > 80) return { ok: false, ralat: 'Nama terlalu panjang (maksimum 80 aksara).' };

    if (typeof input.hadir !== 'boolean') return { ok: false, ralat: 'Sila pilih sama ada anda hadir atau tidak.' };

    var bilangan = 0;
    if (input.hadir) {
      bilangan = Number(input.bilangan);
      if (!Number.isInteger(bilangan) || bilangan < 1 || bilangan > 10) {
        return { ok: false, ralat: 'Bilangan tetamu mestilah antara 1 hingga 10.' };
      }
    }

    var ucapan = String(input.ucapan == null ? '' : input.ucapan).trim();
    if (ucapan.length > 500) return { ok: false, ralat: 'Ucapan terlalu panjang (maksimum 500 aksara).' };

    var data = { nama: nama, hadir: input.hadir, bilangan: bilangan, ucapan: ucapan || null };

    var emel = String(input.emel == null ? '' : input.emel).trim();
    if (emel) {
      if (emel.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emel)) {
        return { ok: false, ralat: 'Sila semak alamat emel anda.' };
      }
      data.emel = emel;
    }

    return { ok: true, data: data };
  }

  function keUtcRingkas(iso) {
    return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  }

  function pautanKalendarGoogle(o) {
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE' +
      '&text=' + encodeURIComponent(o.tajuk) +
      '&dates=' + encodeURIComponent(keUtcRingkas(o.mulaIso) + '/' + keUtcRingkas(o.tamatIso)) +
      '&details=' + encodeURIComponent(o.butiran) +
      '&location=' + encodeURIComponent(o.lokasi);
  }

  function sahkanTuntutan(input) {
    var nama = String(input.nama == null ? '' : input.nama).trim();
    if (nama.length < 1) return { ok: false, ralat: 'Sila isi nama anda.' };
    if (nama.length > 80) return { ok: false, ralat: 'Nama terlalu panjang (maksimum 80 aksara).' };
    return { ok: true, data: { nama: nama } };
  }

  // Pulangkan URL yang dinormalkan jika ia http/https mutlak, jika tidak null.
  function pautanSelamat(teks) {
    if (!teks) return null;
    try {
      var u = new URL(String(teks));
      return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null;
    } catch (e) {
      return null;
    }
  }

  // Ikon lakaran untuk senarai hadiah: [nama ikon, kata kunci (perkataan penuh)]. Padanan pertama menang.
  var KATA_IKON = [
    ['periuk', ['periuk', 'rice cooker', 'nasi']],
    ['airfryer', ['air fryer', 'airfryer', 'penggoreng']],
    ['microwave', ['microwave', 'ketuhar', 'oven', 'gelombang mikro']],
    ['katil', ['cadar', 'katil', 'bantal', 'selimut', 'comforter', 'tilam']],
    ['pinggan', ['pinggan', 'mangkuk', 'cawan', 'dinnerware']],
    ['blender', ['blender', 'pembancuh', 'pengisar']],
    ['seterika', ['seterika', 'iron', 'gosok']],
    ['tuala', ['tuala', 'towel']],
    ['kipas', ['kipas', 'fan']],
    ['cerek', ['cerek', 'kettle', 'jag']],
    ['vakum', ['vakum', 'vacuum', 'hampagas']],
  ];

  function pilihIkon(nama) {
    var teks = String(nama == null ? '' : nama).toLowerCase();
    for (var i = 0; i < KATA_IKON.length; i++) {
      var kata = KATA_IKON[i][1];
      for (var j = 0; j < kata.length; j++) {
        if (new RegExp('(^|[^a-z])' + kata[j] + '([^a-z]|$)').test(teks)) return KATA_IKON[i][0];
      }
    }
    return 'hadiah';
  }

  var BULAN_RINGKAS = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];

  // "7 Dis 2026" dalam waktu Malaysia (UTC+8, tiada waktu jimat siang).
  function tarikhRingkas(iso) {
    var ms = Date.parse(iso == null ? '' : iso);
    if (isNaN(ms)) return '';
    var d = new Date(ms + 8 * 3600e3);
    return d.getUTCDate() + ' ' + BULAN_RINGKAS[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
  }

  var api = {
    pilihIkon: pilihIkon, tarikhRingkas: tarikhRingkas,
    kiraBaki: kiraBaki, binaKalendar: binaKalendar, sahkanRsvp: sahkanRsvp,
    pautanKalendarGoogle: pautanKalendarGoogle, sahkanTuntutan: sahkanTuntutan, pautanSelamat: pautanSelamat,
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Jemputan = api;
})(typeof window !== 'undefined' ? window : globalThis);
