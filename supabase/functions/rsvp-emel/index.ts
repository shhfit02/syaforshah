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
import { binaEmelTetamu, binaEmelPengantin, bolehEmelTetamu } from './emel.js';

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
