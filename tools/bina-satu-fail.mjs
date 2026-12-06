// Gabungkan emel.js + index.ts menjadi satu fail untuk ditampal dalam editor
// Supabase Dashboard (Edge Functions → Via Editor).
// Guna: node tools/bina-satu-fail.mjs   → menulis supabase/dashboard/rsvp-emel.ts
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dari = (p) => fileURLToPath(new URL(p, import.meta.url));
export const SASARAN = dari('../supabase/dashboard/rsvp-emel.ts');

export function binaSatuFail() {
  const baris = (f) => readFileSync(dari(f), 'utf8').replace(/\r\n/g, '\n');
  const emel = baris('../supabase/functions/rsvp-emel/emel.js')
    .replace(/^export (const|function) /gm, '$1 ');
  const index = baris('../supabase/functions/rsvp-emel/index.ts');

  const importEmel = /^import \{[^}]*\} from '\.\/emel\.js';\n/m;
  if (!importEmel.test(index)) throw new Error("index.ts: import './emel.js' tidak dijumpai");
  const [kepala, badan] = index.replace(importEmel, '\u0000').split('\u0000');

  return '// @ts-nocheck\n' +
    '// FAIL DIJANA — jangan sunting. Sumber: supabase/functions/rsvp-emel/{index.ts,emel.js}\n' +
    '// Jana semula: node tools/bina-satu-fail.mjs\n' +
    '// Tampal SELURUH fail ini ke dalam index.ts fungsi rsvp-emel di Supabase Dashboard.\n\n' +
    kepala + '\n// ===== Templat emel (daripada emel.js) =====\n\n' + emel +
    '\n// ===== Fungsi (daripada index.ts) =====\n' + badan;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  mkdirSync(dari('../supabase/dashboard'), { recursive: true });
  writeFileSync(SASARAN, binaSatuFail());
  console.log('Ditulis:', SASARAN);
}
