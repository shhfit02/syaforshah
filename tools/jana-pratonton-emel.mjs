import { writeFileSync, mkdirSync } from 'node:fs';
import { binaEmelTetamu, binaEmelPengantin } from '../supabase/functions/rsvp-emel/emel.js';
import { fileURLToPath } from 'node:url';
// Jana pratonton templat emel RSVP ke pratonton-emel/ (data contoh).
// Guna: node tools/jana-pratonton-emel.mjs [URL laman, lalai http://localhost:5500]
const OUT = fileURLToPath(new URL('../pratonton-emel', import.meta.url));
mkdirSync(OUT, { recursive: true });
const PAUTAN = process.argv[2] || 'http://localhost:5500';
const masa = new Date().toISOString();
const contoh = [
  ['tetamu-hadir', 'Tetamu — hadir', binaEmelTetamu({ nama: 'Keluarga Encik Ali', hadir: true, bilangan: 4, ucapan: 'Selamat pengantin baru Shah & Syaf! Semoga berkekalan hingga ke jannah.', emel: 'ali@contoh.com', created_at: masa }, PAUTAN)],
  ['tetamu-tidak-hadir', 'Tetamu — tidak hadir', binaEmelTetamu({ nama: 'Aminah', hadir: false, bilangan: 0, ucapan: 'Maaf tak dapat datang, semoga majlis berjalan lancar. Tahniah!', emel: 'aminah@contoh.com', created_at: masa }, PAUTAN)],
  ['pengantin-hadir', 'Notifikasi kepada awak — hadir', binaEmelPengantin({ nama: 'Keluarga Encik Ali', hadir: true, bilangan: 4, ucapan: 'Selamat pengantin baru Shah & Syaf! Semoga berkekalan hingga ke jannah.', emel: 'ali@contoh.com', created_at: masa })],
  ['pengantin-tidak-hadir', 'Notifikasi kepada awak — tidak hadir, tanpa emel', binaEmelPengantin({ nama: 'Pak Long Hassan', hadir: false, bilangan: 0, ucapan: null, emel: null, created_at: masa })],
];
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
for (const [fail, , e] of contoh) {
  writeFileSync(`${OUT}/${fail}.html`, e.html);
  writeFileSync(`${OUT}/${fail}-teks.html`, `<!DOCTYPE html><meta charset="utf-8"><pre style="white-space:pre-wrap;font:15px/1.5 system-ui,sans-serif;max-width:600px;margin:20px auto;padding:0 16px">${esc(e.teks)}</pre>`);
}
writeFileSync(`${OUT}/index.html`, `<!DOCTYPE html><html lang="ms"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pratonton emel RSVP</title>
<style>body{margin:0;background:#e9e4dc;font-family:Georgia,serif;color:#4A1220}h1{font-weight:normal;font-style:italic;text-align:center;margin:24px 0 4px}p.n{text-align:center;margin:0 0 20px;color:#8E3B4A}
.grid{display:flex;flex-wrap:wrap;gap:28px;justify-content:center;padding:0 16px 40px}.kad{width:400px;max-width:100%}.kad h2{font-size:17px;font-weight:normal;margin:0 0 4px}.subjek{font-size:13px;color:#555;margin:0 0 8px;font-family:system-ui,sans-serif}
.subjek b{color:#222}iframe{width:400px;max-width:100%;height:860px;border:1px solid #c9bfb2;border-radius:10px;background:#fff}.kad a{font-size:13px;color:#6B1E2E;margin-right:10px}</style></head><body>
<h1>Pratonton emel RSVP</h1><p class="n">Lebar 400px, macam di telefon. Data contoh sahaja.</p><div class="grid">
${contoh.map(([f, t, e]) => `<div class="kad"><h2>${t}</h2><p class="subjek">Subjek: <b>${esc(e.subjek)}</b></p><iframe src="${f}.html" title="${t}"></iframe><div><a href="${f}.html" target="_blank">Buka penuh</a><a href="${f}-teks.html" target="_blank">Versi teks</a></div></div>`).join('\n')}
</div></body></html>`);
console.log('siap');
