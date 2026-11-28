// Fair speed A/B of two Tesseract models: the same pages, the two models interleaved page by page (the order flips every page,
// so a busy PC slows both alike), the app's settings (ara+eng passes, 250 dpi, clean-up on: tools/ocr-accuracy.mjs defaults).
//   node tools/ocr-gpu/speed-ab.mjs [--a ara] [--b ara_Fp] [--pages real/s-16-...,real/w-...]   (default: 20 pages, mixed below)
// Prints each page's seconds and the median / p90 per model. Model load is outside the timed part (ocr-accuracy times picture + read).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const A = arg('a', 'ara'), B = arg('b', 'ara_Fp');
const tags = JSON.parse(fs.readFileSync('tests/fixtures/ocr/real/manifest.json', 'utf8'));
const pick = (f, n) => tags.filter(f).map((t) => t.file).sort().slice(0, n);
const pages = arg('pages', '') ? arg('pages').split(',') : [
  ...pick((t) => t.type === 'numbers', 1),
  ...pick((t) => t.scan === 'ocr_arabic_books', 8),                                   // old books (7 full tashkeel + 1 some)
  ...pick((t) => t.arrangement === 'full tashkeel' && t.scan === 'Misraj-DocOCR', 3),
  ...pick((t) => t.arrangement === 'plain' && t.scan === 'Misraj-DocOCR' && t.type === 'prose', 8),
].map((f) => 'real/' + f.replace(/\.pdf$/, ''));
const secs = { [A]: [], [B]: [] };
function one(model, page) {
  const r = spawnSync(process.execPath, ['tools/ocr-accuracy.mjs', '--only', page, '--ara', model], { encoding: 'utf8', maxBuffer: 1 << 26 });
  const name = page.split('/').pop(), row = r.stdout.split('\n').find((l) => l.startsWith(name + ' ') || l.startsWith(name.slice(0, 27)));
  if (!row) throw new Error(`no row for ${page} (${model}): ${(r.stderr || r.stdout).slice(-400)}`);
  const s = +row.trim().split(/\s+/).at(-1), placed = row.match(/([\d.]+) %\s+\d+ %/)?.[1];
  secs[model].push(s); return `${model} ${s.toFixed(1)} s, placed ${placed} %`;
}
pages.forEach((p, i) => console.log(p.padEnd(40), (i % 2 ? [B, A] : [A, B]).map((m) => one(m, p)).join(' | ')));
const q = (xs, f) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.ceil(f * s.length) - 1)]; };
for (const m of [A, B]) console.log(`${m.padEnd(8)} median ${q(secs[m], 0.5).toFixed(1)} s/page, p90 ${q(secs[m], 0.9).toFixed(1)} s/page (${secs[m].length} pages)`);
console.log(`ratio ${B}/${A}: median ${(q(secs[B], 0.5) / q(secs[A], 0.5)).toFixed(2)}x, per-page median ${q(secs[B].map((s, i) => s / secs[A][i]), 0.5).toFixed(2)}x`);
