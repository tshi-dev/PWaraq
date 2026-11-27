// Copies the OCR engine (Tesseract WebAssembly, tesseract.js 6.0.1) and the Arabic + English language data from Waraq 0.3.3
// into public/ocr/ (git-ignored: ~19 MB). The Arabic model there is tessdata's standard LSTM one (the integer form of
// tessdata_best).  node tools/get-ocr.mjs [folder with the files] [--best]
// --best also downloads tessdata_best/ara.traineddata (float model, 12.6 MB; github.com/tesseract-ocr/tessdata_best,
// Apache-2.0 like LICENSE-data.txt) as ara_best.traineddata.gz, for tools/ocr-accuracy.mjs --ara ara_best. Measured 20 Oct
// 2026: +0.5 % words over the standard model, so the app does not use it.
// Also Waraq's own "old books and vowelled text" model (the OCR panel's opt-in): ara_old.traineddata.gz, copied from
// --old <file> (default D:\ocr-gpu-work\models\ara_Fcp.traineddata.gz, see tools/ocr-gpu/README.md) and checked by sha256,
// with its notice NOTICE-ara_old.txt.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const argv = process.argv.slice(2), oldAt = argv.indexOf('--old');
const old = oldAt >= 0 ? argv[oldAt + 1] : 'D:/ocr-gpu-work/models/ara_Fcp.traineddata.gz';
const OLD_SHA256 = '9c2383878e458d6a03edc2c25c6d4e943ebd1b9e2f9f922a4c0cc4647e72e7da';
const args = argv.filter((a, i) => a !== '--best' && (oldAt < 0 || (i !== oldAt && i !== oldAt + 1)));
const from = args[0] ?? path.join(import.meta.dirname, '..', '..', 'waraq', 'dist', 'vendor', 'ocr');
const to = path.join(import.meta.dirname, '..', 'public', 'ocr');
fs.mkdirSync(to, { recursive: true });
for (const f of ['tesseract.min.js', 'worker.min.js', 'tesseract-core-lstm.wasm.js', 'tesseract-core-lstm.wasm', 'tesseract-core-simd-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm',
  'ara.traineddata.gz', 'eng.traineddata.gz', 'LICENSE-tesseract.txt', 'LICENSE-core.txt', 'LICENSE-data.txt']) {
  fs.copyFileSync(path.join(from, f), path.join(to, f));
}
console.log('OCR files copied to', to);
if (process.argv.includes('--best')) {
  const bytes = await (await fetch('https://github.com/tesseract-ocr/tessdata_best/raw/main/ara.traineddata')).bytes();
  fs.writeFileSync(path.join(to, 'ara_best.traineddata.gz'), zlib.gzipSync(bytes));
  console.log('tessdata_best Arabic model added as ara_best.traineddata.gz');
}
const oldBytes = fs.existsSync(old) ? fs.readFileSync(old) : null;
if (!oldBytes) { console.error(`get-ocr: the old-books model is missing: ${old} (pass --old <ara_Fcp.traineddata.gz>; see tools/ocr-gpu/README.md)`); process.exit(1); }
if (crypto.createHash('sha256').update(oldBytes).digest('hex') !== OLD_SHA256) { console.error(`get-ocr: ${old} is not the released old-books model (sha256 differs)`); process.exit(1); }
fs.writeFileSync(path.join(to, 'ara_old.traineddata.gz'), oldBytes);
fs.copyFileSync(path.join(import.meta.dirname, 'ocr-gpu', 'NOTICE-ara_old.txt'), path.join(to, 'NOTICE-ara_old.txt'));
console.log('old-books Arabic model added as ara_old.traineddata.gz');
