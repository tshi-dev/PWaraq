// After `vite build`: removes what must never ship from a build folder (default dist/):
// the _test folder, and OCR models other than the released ones — tools/ocr-gpu writes its candidate
// models (ara_<NAME>p.traineddata.gz) into public/ocr so the app's Tesseract can test them.
//   node tools/dev/prune-dist.mjs [dir]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SHIPPED_MODELS = ['ara.traineddata.gz', 'ara_best.traineddata.gz', 'ara_old.traineddata.gz', 'eng.traineddata.gz'];

/** Deletes _test and unreleased models under `dir`; returns the removed paths (relative). */
export function prune(dir) {
  const removed = [];
  if (fs.existsSync(path.join(dir, '_test'))) { fs.rmSync(path.join(dir, '_test'), { recursive: true, force: true }); removed.push('_test'); }
  const ocr = path.join(dir, 'ocr');
  if (fs.existsSync(ocr)) for (const f of fs.readdirSync(ocr)) {
    if (f.endsWith('.traineddata') || f.endsWith('.traineddata.gz')) if (!SHIPPED_MODELS.includes(f)) { fs.rmSync(path.join(ocr, f)); removed.push('ocr/' + f); }
  }
  return removed;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const removed = prune(path.resolve(process.argv[2] ?? 'dist'));
  if (removed.length) console.log('prune-dist: removed ' + removed.join(', '));
}
