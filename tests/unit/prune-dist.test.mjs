import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { prune, SHIPPED_MODELS } from '../../tools/dev/prune-dist.mjs';

test('prune keeps the released OCR models and the engine, removes candidate models and _test', () => {
  assert.ok(SHIPPED_MODELS.includes('ara_old.traineddata.gz')); // the OCR panel's old-books model
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'prune-'));
  fs.mkdirSync(path.join(d, 'ocr')); fs.mkdirSync(path.join(d, '_test'));
  for (const f of [...SHIPPED_MODELS, 'ara_Fp.traineddata.gz', 'ara_wqHIp.traineddata.gz', 'x.traineddata', 'tesseract-core-lstm.wasm', 'worker.min.js']) fs.writeFileSync(path.join(d, 'ocr', f), 'x');
  const removed = prune(d).sort();
  assert.deepEqual(removed, ['_test', 'ocr/ara_Fp.traineddata.gz', 'ocr/ara_wqHIp.traineddata.gz', 'ocr/x.traineddata']);
  assert.deepEqual(fs.readdirSync(path.join(d, 'ocr')).sort(), [...SHIPPED_MODELS, 'tesseract-core-lstm.wasm', 'worker.min.js'].sort());
  fs.rmSync(d, { recursive: true, force: true });
});
