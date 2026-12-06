// @ts-nocheck
// FAIL DIJANA — jangan sunting. Sumber: supabase/functions/rsvp-emel/{index.ts,emel.js}
// Jana semula: node tools/bina-satu-fail.mjs
// Tampal SELURUH fail ini ke dalam index.ts fungsi rsvp-emel di Supabase Dashboard.

// Supabase Edge Function: rsvp-emel
// Dipanggil oleh Database Webhook (jadual rsvp, INSERT). Menghantar:
//   1. notifikasi kepada pengantin (setiap RSVP)
//   2. emel pengesahan kepada tetamu (jika tetamu mengisi emel, tertakluk had anti-spam)
// melalui Gmail SMTP (port 465, App Password).
//
// Rahsia (Dashboard → Edge Functions → Secrets):
//   GMAIL_USER          alamat Gmail pengirim
//   GMAIL_APP_PASSWORD  App Password 16 aksara (bukan kata laluan biasa)
//   RAHSIA_WEBHOOK      rentetan rawak; sama dengan header x-rahsia-webhook pada webhook
//   EMEL_PENGANTIN      (pilihan) penerima notifikasi; lalai = GMAIL_USER
//   PAUTAN_JEMPUTAN     (pilihan) URL laman jemputan, untuk butang & gambar dalam emel
// SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY disediakan secara automatik oleh Supabase.

import nodemailer from 'npm:nodemailer@6.9.16';
import { createClient } from 'npm:@supabase/supabase-js@2.120.0';

// ===== Templat emel (daripada emel.js) =====

// Templat emel RSVP — fungsi tulen, tiada akses rangkaian.
// Digunakan oleh index.ts (Supabase Edge Function) dan diuji dengan `node --test`.

const MAJLIS = {
  tajuk: 'Walimatul Urus Shah & Syaf',
  tarikh: 'Jumaat, 1 Januari 2027',
  hijri: '16 Rejab 1448H',
  masa: '2:00 petang – selesai',
  alamat: 'Tiang Lampu 11, No 4, Kampung Parit Haji Salleh, 82100 Ayer Baloi, Pontian, Johor',
  mulaIso: '2027-01-01T14:00:00+08:00',
  tamatIso: '2027-01-01T18:00:00+08:00',
  aturcara: [
    ['2:00 ptg', 'Jamuan makan (hingga selesai)'],
    ['3:00 ptg', 'Ketibaan pengantin'],
  ],
  waze: 'https://waze.com/ul?ll=1.644273,103.302562&navigate=yes',
  maps: 'https://www.google.com/maps/search/?api=1&query=1.644273,103.302562',
};

const WARKAH = {
  hadir: [
    'Terima kasih kerana sudi meluangkan masa untuk bersama kami pada hari yang paling bermakna dalam hidup kami. Kehadiran anda bukan sekadar memenuhi majlis, tetapi melengkapkan kegembiraan kami berdua dan keluarga.',
    'Setiap senyuman, doa dan restu yang anda bawa akan kami simpan sebagai kenangan yang paling indah. Semoga perjalanan anda ke majlis dipermudahkan, dan semoga Allah membalas kebaikan anda dengan keberkatan yang berlipat ganda.',
    'Kami nantikan kehadiran anda.',
  ],
  tidakHadir: [
    'Terima kasih kerana mengingati kami pada hari yang paling bermakna dalam hidup kami. Walaupun anda tidak dapat bersama, ingatan dan doa anda sudah cukup bermakna buat kami berdua dan keluarga.',
    'Jarak tidak pernah mengurangkan erti sebuah restu. Semoga anda sentiasa dalam kesihatan dan kebahagiaan, dan semoga Allah membalas kebaikan anda dengan keberkatan yang berlipat ganda.',
    'Semoga kita dapat bertemu lagi dalam keadaan yang lebih baik.',
  ],
  penutup: 'Dengan penuh kasih,',
  doa: 'بَارَكَ ٱللَّٰهُ لَكُمَا وَبَارَكَ عَلَيْكُمَا وَجَمَعَ بَيْنَكُمَا فِي خَيْرٍ',
  maksud: '“Semoga Allah memberkati kamu berdua, melimpahkan keberkatan ke atas kamu, dan menghimpunkan kamu berdua dalam kebaikan.”',
  tandatangan: 'Shah & Syaf',
};

const HAD_SEHARI_SATU_ALAMAT = 3;
const HAD_SEJAM_SEMUA = 60;

// Kiraan termasuk RSVP yang sedang diproses.
function bolehEmelTetamu(kiraanAlamat24j, kiraanSemua1j) {
  return kiraanAlamat24j <= HAD_SEHARI_SATU_ALAMAT && kiraanSemua1j <= HAD_SEJAM_SEMUA;
}

const W = {
  kertas: '#FAF3E8', kertasGelap: '#F1E4D0', maroon: '#6B1E2E', maroonGelap: '#4A1220',
  maroonLembut: '#8E3B4A', emas: '#C5A27A', merahJambu: '#F5E3DE',
};
const SERIF = "Georgia, 'Times New Roman', serif";

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function satuBaris(s) {
  return String(s == null ? '' : s).replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function utcRingkas(iso) {
  return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function pautanKalendar(pautanJemputan) {
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE' +
    '&text=' + encodeURIComponent(MAJLIS.tajuk) +
    '&dates=' + encodeURIComponent(utcRingkas(MAJLIS.mulaIso) + '/' + utcRingkas(MAJLIS.tamatIso)) +
    '&details=' + encodeURIComponent('Majlis perkahwinan Mohamad Shah Fitri & Ayunie Syafiqah.' + (pautanJemputan ? ' ' + pautanJemputan : '')) +
    '&location=' + encodeURIComponent(MAJLIS.alamat);
}

function masaMalaysia(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('ms-MY', {
      timeZone: 'Asia/Kuala_Lumpur', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit',
    });
  } catch (_) { return String(iso); }
}

/* ---------------- Blok HTML ---------------- */

function bekas(isi, pratajuk) {
  return '<!DOCTYPE html><html lang="ms"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta name="color-scheme" content="light"><title>' + esc(MAJLIS.tajuk) + '</title></head>' +
    '<body style="margin:0;padding:0;background:' + W.kertasGelap + ';">' +
    '<div style="display:none;max-height:0;overflow:hidden;opacity:0;">' + esc(pratajuk) + '</div>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:' + W.kertasGelap + ';">' +
    '<tr><td align="center" style="padding:24px 12px;">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:' + W.kertas + ';border:1px solid ' + W.emas + ';border-radius:6px;font-family:' + SERIF + ';color:' + W.maroonGelap + ';">' +
    isi +
    '</table></td></tr></table></body></html>';
}

function kepala(pautanJemputan) {
  const bunga = pautanJemputan
    ? '<img src="' + esc(pautanJemputan.replace(/\/$/, '') + '/images/emel-bunga.jpg') + '" width="360" height="139" alt="" style="display:block;margin:0 auto 6px;width:100%;max-width:360px;height:auto;border:0;">'
    : '';
  return '<tr><td align="center" style="padding:28px 28px 8px;">' + bunga +
    '<div style="font-size:15px;font-style:italic;letter-spacing:1px;color:' + W.maroonLembut + ';">Walimatul Urus</div>' +
    '<div style="font-size:40px;font-style:italic;line-height:1.2;color:' + W.maroon + ';margin:4px 0 2px;">Shah &amp; Syaf</div>' +
    '<div style="font-size:15px;color:' + W.maroonLembut + ';">' + esc(MAJLIS.tarikh) + '</div>' +
    garisEmas() + '</td></tr>';
}

function garisEmas() {
  return '<div style="width:96px;height:1px;background:' + W.emas + ';margin:18px auto 0;line-height:1px;font-size:1px;">&nbsp;</div>';
}

function perenggan(html, gaya) {
  return '<tr><td style="padding:6px 32px;font-size:16px;line-height:1.65;' + (gaya || '') + '">' + html + '</td></tr>';
}

function tajukKecil(teks) {
  return '<tr><td align="center" style="padding:22px 32px 6px;font-size:22px;font-style:italic;color:' + W.maroon + ';">' + esc(teks) + '</td></tr>';
}

function kadStatus(label, nilai, hadir) {
  const latar = hadir ? W.maroon : W.merahJambu;
  const warna = hadir ? W.kertas : W.maroon;
  return '<tr><td style="padding:14px 32px;">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:' + latar + ';border-radius:6px;">' +
    '<tr><td align="center" style="padding:16px;color:' + warna + ';font-family:' + SERIF + ';">' +
    '<div style="font-size:13px;letter-spacing:1px;opacity:.85;">' + esc(label) + '</div>' +
    '<div style="font-size:22px;margin-top:4px;">' + esc(nilai) + '</div>' +
    '</td></tr></table></td></tr>';
}

function jadualButiran(baris) {
  return '<tr><td style="padding:4px 32px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">' +
    baris.map(([k, v]) =>
      '<tr><td valign="top" style="padding:8px 12px 8px 0;width:84px;font-size:14px;font-style:italic;color:' + W.maroonLembut + ';border-bottom:1px solid ' + W.kertasGelap + ';">' + esc(k) + '</td>' +
      '<td valign="top" style="padding:8px 0;font-size:16px;line-height:1.5;border-bottom:1px solid ' + W.kertasGelap + ';">' + v + '</td></tr>'
    ).join('') +
    '</table></td></tr>';
}

function butang(teks, href, utama) {
  const latar = utama ? W.maroon : W.kertas;
  const warna = utama ? W.kertas : W.maroon;
  return '<a href="' + esc(href) + '" target="_blank" style="display:inline-block;margin:4px;padding:11px 18px;border:1px solid ' + W.maroon + ';border-radius:999px;background:' + latar + ';color:' + warna + ';font-family:' + SERIF + ';font-size:15px;text-decoration:none;">' + esc(teks) + '</a>';
}

function gambarPasangan(pautanJemputan) {
  if (!pautanJemputan) return '';
  return '<tr><td align="center" style="padding:12px 32px 2px;">' +
    '<img src="' + esc(pautanJemputan.replace(/\/$/, '') + '/images/emel-pasangan.jpg') + '" width="220" height="100" alt="Shah &amp; Syaf" style="display:block;margin:0 auto;width:220px;max-width:100%;height:auto;border:0;">' +
    '</td></tr>';
}

function blokWarkah(nama, hadir, pautanJemputan) {
  return tajukKecil('Warkah penghargaan') +
    perenggan('<em>Buat ' + esc(nama) + ' yang kami kasihi,</em>', 'padding-top:10px;color:' + W.maroon + ';') +
    (hadir ? WARKAH.hadir : WARKAH.tidakHadir).map((p) => perenggan(esc(p), 'padding-top:8px;')).join('') +
    '<tr><td align="center" dir="rtl" lang="ar" style="padding:16px 32px 4px;font-size:22px;line-height:1.8;color:' + W.maroon + ';font-family:\'Amiri\',\'Traditional Arabic\',serif;">' + esc(WARKAH.doa) + '</td></tr>' +
    perenggan('<em>' + esc(WARKAH.maksud) + '</em>', 'text-align:center;font-size:15px;color:' + W.maroonLembut + ';') +
    '<tr><td align="center" style="padding:18px 32px 0;font-size:15px;font-style:italic;color:' + W.maroonLembut + ';">' + esc(WARKAH.penutup) + '</td></tr>' +
    gambarPasangan(pautanJemputan) +
    '<tr><td align="center" style="padding:2px 32px 4px;font-size:28px;font-style:italic;color:' + W.maroon + ';">' + esc(WARKAH.tandatangan) + '</td></tr>';
}

function kaki(teks) {
  return '<tr><td align="center" style="padding:26px 32px 28px;font-size:12px;line-height:1.6;color:' + W.maroonLembut + ';">' +
    garisEmas() + '<div style="margin-top:14px;">' + teks + '</div>' +
    '<div style="margin-top:6px;letter-spacing:2px;">#SYAFORSHAH</div></td></tr>';
}

/* ---------------- Emel kepada tetamu ---------------- */

function binaEmelTetamu(r, pautanJemputan) {
  const nama = satuBaris(r.nama);
  const hadir = !!r.hadir;
  const statusNilai = hadir ? r.bilangan + ' orang' : 'Tidak dapat hadir';
  const pembuka = hadir
    ? 'Pengesahan kehadiran anda telah kami terima. Berikut butiran majlis untuk rujukan anda.'
    : 'Maklum balas kehadiran anda telah kami terima. Berikut butiran majlis untuk rujukan anda.';

  let isi = kepala(pautanJemputan) +
    perenggan('Assalamualaikum <strong>' + esc(nama) + '</strong>,', 'padding-top:18px;') +
    perenggan(esc(pembuka)) +
    kadStatus(hadir ? 'Kehadiran disahkan' : 'Status kehadiran', statusNilai, hadir) +
    tajukKecil('Butiran majlis') +
    jadualButiran([
      ['Tarikh', esc(MAJLIS.tarikh) + '<br><span style="font-size:14px;font-style:italic;color:' + W.maroonLembut + ';">' + esc(MAJLIS.hijri) + '</span>'],
      ['Masa', esc(MAJLIS.masa)],
      ['Tempat', esc(MAJLIS.alamat)],
    ]);

  if (hadir) {
    isi += tajukKecil('Aturcara') +
      jadualButiran(MAJLIS.aturcara.map(([m, a]) => [m, esc(a)])) +
      '<tr><td align="center" style="padding:18px 24px 4px;">' +
      butang('Waze', MAJLIS.waze, true) + butang('Google Maps', MAJLIS.maps, true) +
      '<br>' + butang('Tambah ke kalendar', pautanKalendar(pautanJemputan), false) +
      '</td></tr>';
  }

  if (!hadir && r.ucapan) {
    isi += tajukKecil('Ucapan anda') +
      '<tr><td style="padding:6px 32px;"><div style="border-left:3px solid ' + W.emas + ';padding:8px 14px;font-size:16px;font-style:italic;line-height:1.6;color:' + W.maroonGelap + ';white-space:pre-line;">' + esc(r.ucapan) + '</div></td></tr>';
  }

  isi += blokWarkah(nama, hadir, pautanJemputan);

  if (pautanJemputan) {
    isi += '<tr><td align="center" style="padding:18px 24px 0;">' + butang('Buka kad jemputan', pautanJemputan, false) + '</td></tr>';
  }

  isi += kaki('Emel ini dihantar kerana maklum balas kehadiran dibuat atas nama ' + esc(nama) + ' di kad jemputan Shah &amp; Syaf. Jika bukan anda yang membuatnya, abaikan emel ini.');

  const teks = [
    'Assalamualaikum ' + nama + ',',
    '',
    pembuka,
    '',
    (hadir ? 'Kehadiran disahkan: ' : 'Status kehadiran: ') + statusNilai,
    '',
    'BUTIRAN MAJLIS',
    'Tarikh: ' + MAJLIS.tarikh + ' (' + MAJLIS.hijri + ')',
    'Masa: ' + MAJLIS.masa,
    'Tempat: ' + MAJLIS.alamat,
  ];
  if (hadir) {
    teks.push('', 'ATURCARA');
    MAJLIS.aturcara.forEach(([m, a]) => teks.push(m + '  ' + a));
    teks.push('', 'Waze: ' + MAJLIS.waze, 'Google Maps: ' + MAJLIS.maps, 'Tambah ke kalendar: ' + pautanKalendar(pautanJemputan));
  }
  if (!hadir && r.ucapan) teks.push('', 'Ucapan anda:', String(r.ucapan));
  teks.push('', 'WARKAH PENGHARGAAN', '', 'Buat ' + nama + ' yang kami kasihi,', '');
  (hadir ? WARKAH.hadir : WARKAH.tidakHadir).forEach((p) => teks.push(p, ''));
  teks.push(WARKAH.doa, WARKAH.maksud, '', WARKAH.penutup, WARKAH.tandatangan);
  if (pautanJemputan) teks.push('', 'Kad jemputan: ' + pautanJemputan);

  return {
    subjek: (hadir ? 'Pengesahan Kehadiran' : 'Maklum Balas Kehadiran') + ' — ' + MAJLIS.tajuk,
    html: bekas(isi, (hadir ? 'Kehadiran disahkan, ' + statusNilai : 'Maklum balas anda telah diterima') + ' — ' + MAJLIS.tarikh),
    teks: teks.join('\n'),
  };
}

/* ---------------- Notifikasi kepada pengantin ---------------- */

function binaEmelPengantin(r) {
  const nama = satuBaris(r.nama);
  const hadir = !!r.hadir;
  const status = hadir ? 'Hadir (' + r.bilangan + ' orang)' : 'Tidak hadir';
  const emel = r.emel ? satuBaris(r.emel) : '';
  const masa = masaMalaysia(r.created_at);

  const isi =
    '<tr><td align="center" style="padding:28px 28px 4px;">' +
    '<div style="font-size:15px;font-style:italic;color:' + W.maroonLembut + ';">Notifikasi RSVP</div>' +
    '<div style="font-size:30px;font-style:italic;color:' + W.maroon + ';margin-top:4px;">RSVP baru</div>' +
    garisEmas() + '</td></tr>' +
    kadStatus(nama, status, hadir) +
    jadualButiran([
      ['Nama', esc(nama)],
      ['Kehadiran', esc(hadir ? 'Hadir' : 'Tidak hadir')],
      ['Bilangan', esc(String(hadir ? r.bilangan : 0))],
      ['Emel', emel ? '<a href="mailto:' + esc(emel) + '" style="color:' + W.maroon + ';">' + esc(emel) + '</a>' : '<span style="color:' + W.maroonLembut + ';font-style:italic;">(tiada)</span>'],
      ['Ucapan', r.ucapan ? '<span style="white-space:pre-line;">' + esc(r.ucapan) + '</span>' : '<span style="color:' + W.maroonLembut + ';font-style:italic;">(tiada)</span>'],
      ['Masa', esc(masa)],
    ]) +
    kaki('Senarai penuh ada di Supabase → Table Editor → rsvp.' + (emel ? ' Tekan Reply untuk membalas terus kepada tetamu.' : ''));

  const teks = [
    'RSVP baru',
    '',
    'Nama: ' + nama,
    'Kehadiran: ' + (hadir ? 'Hadir' : 'Tidak hadir'),
    'Bilangan: ' + (hadir ? r.bilangan : 0),
    'Emel: ' + (emel || '(tiada)'),
    'Ucapan: ' + (r.ucapan ? String(r.ucapan) : '(tiada)'),
    'Masa: ' + masa,
  ].join('\n');

  return {
    subjek: 'RSVP baru: ' + nama + ' — ' + status,
    html: bekas(isi, nama + ' — ' + status),
    teks,
  };
}

// ===== Fungsi (daripada index.ts) =====

const env = (k: string) => (Deno.env.get(k) ?? '').trim();

function balas(status: number, isi: unknown) {
  return new Response(JSON.stringify(isi), { status, headers: { 'Content-Type': 'application/json' } });
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return balas(405, { ralat: 'Kaedah tidak dibenarkan' });

  const rahsia = env('RAHSIA_WEBHOOK');
  if (!rahsia || req.headers.get('x-rahsia-webhook') !== rahsia) {
    return balas(401, { ralat: 'Tidak dibenarkan' });
  }

  let muatan: { type?: string; table?: string; record?: { id?: number } };
  try { muatan = await req.json(); } catch { return balas(400, { ralat: 'JSON tidak sah' }); }
  if (muatan.type !== 'INSERT' || muatan.table !== 'rsvp' || !muatan.record?.id) {
    return balas(200, { diabaikan: true });
  }

  const gmailUser = env('GMAIL_USER');
  const gmailPass = env('GMAIL_APP_PASSWORD').replace(/\s+/g, '');
  if (!gmailUser || !gmailPass) return balas(500, { ralat: 'GMAIL_USER / GMAIL_APP_PASSWORD belum ditetapkan' });
  const emelPengantin = env('EMEL_PENGANTIN') || gmailUser;
  const pautanJemputan = env('PAUTAN_JEMPUTAN');

  const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });

  // Baca semula baris daripada pangkalan data; jangan bergantung pada isi webhook.
  const { data: r, error: ralatBaca } = await db.from('rsvp')
    .select('id, created_at, nama, hadir, bilangan, ucapan, emel')
    .eq('id', muatan.record.id)
    .single();
  if (ralatBaca || !r) {
    console.error('Gagal membaca RSVP', ralatBaca);
    return balas(500, { ralat: 'RSVP tidak dijumpai' });
  }

  const pengangkut = nodemailer.createTransport({
    host: 'smtp.gmail.com', port: 465, secure: true,
    auth: { user: gmailUser, pass: gmailPass },
  });
  const daripada = { name: 'Shah & Syaf', address: gmailUser };
  const keputusan: Record<string, string> = {};

  // 1. Notifikasi kepada pengantin
  try {
    const e = binaEmelPengantin(r);
    await pengangkut.sendMail({
      from: daripada, to: emelPengantin, replyTo: r.emel || undefined,
      subject: e.subjek, html: e.html, text: e.teks,
    });
    keputusan.pengantin = 'dihantar';
  } catch (err) {
    console.error('Gagal menghantar notifikasi pengantin', err);
    keputusan.pengantin = 'gagal';
  }

  // 2. Pengesahan kepada tetamu
  if (!r.emel) {
    keputusan.tetamu = 'tiada emel';
  } else {
    try {
      const sehariLalu = new Date(Date.now() - 24 * 3600e3).toISOString();
      const sejamLalu = new Date(Date.now() - 3600e3).toISOString();
      const [satuAlamat, semua] = await Promise.all([
        db.from('rsvp').select('id', { count: 'exact', head: true }).eq('emel', r.emel).gte('created_at', sehariLalu),
        db.from('rsvp').select('id', { count: 'exact', head: true }).not('emel', 'is', null).gte('created_at', sejamLalu),
      ]);
      if (satuAlamat.error || semua.error) throw satuAlamat.error || semua.error;

      if (!bolehEmelTetamu(satuAlamat.count ?? 0, semua.count ?? 0)) {
        console.warn('Had anti-spam dicapai; emel tetamu dilangkau', { id: r.id, satuAlamat: satuAlamat.count, semua: semua.count });
        keputusan.tetamu = 'dilangkau (had anti-spam)';
      } else {
        const e = binaEmelTetamu(r, pautanJemputan);
        await pengangkut.sendMail({
          from: daripada, to: r.emel, replyTo: emelPengantin,
          subject: e.subjek, html: e.html, text: e.teks,
        });
        keputusan.tetamu = 'dihantar';
      }
    } catch (err) {
      console.error('Gagal menghantar emel tetamu', err);
      keputusan.tetamu = 'gagal';
    }
  }

  console.log('rsvp-emel', { id: r.id, ...keputusan });
  return balas(200, keputusan);
});
