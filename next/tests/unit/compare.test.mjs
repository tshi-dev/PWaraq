// Compare: normalisation, the word diff, page pairing, and the fixture versions read with the real engine.  pnpm test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as m from '../../engine/mupdf-wasm/dist/mupdf.js';
import { normal, diffWords, alignPages, compare, pageWords } from '../../src/lib/engine/compare.ts';

const words = (s) => s.split(' ').filter(Boolean).map((text, i) => ({ text, box: [i * 10, 0, i * 10 + 8, 10] }));
const brief = (cs) => cs.map((c) => [c.kind, c.was, c.now]);

test('normal: tatweel, Arabic-Indic and Persian digits, presentation forms, direction marks; tashkeel only when asked', () => {
  assert.equal(normal('الشـــروط'), 'الشروط');
  assert.equal(normal('٢٠٢٦'), '2026');
  assert.equal(normal('۱۵'), '15');
  assert.equal(normal('ﻛﺘﺎﺏ'), 'كتاب'); // presentation forms
  assert.equal(normal('‏مرحبا‎'), 'مرحبا');
  assert.equal(normal('كَتَبَ'), 'كَتَبَ');
  assert.equal(normal('كَتَبَ', { tashkeel: true }), 'كتب');
  assert.equal(normal('Hello'), 'Hello'); // case is a real change
});

test('diff (English): a changed date, an added sentence, a removed word; nothing for equal text', () => {
  assert.deepEqual(diffWords(words('starts on 15 March 2026.'), words('starts on 30 March 2026.')), [{ kind: 'changed', was: '15', now: '30', old: [[20, 0, 28, 10]], new: [[20, 0, 28, 10]] }]);
  assert.deepEqual(brief(diffWords(words('due within thirty days.'), words('due within thirty days. Late payment adds a fee.'))), [['added', '', 'Late payment adds a fee.']]);
  const rm = diffWords(words('end it with written notice.'), words('end it with notice.'));
  assert.deepEqual(brief(rm), [['removed', 'written', '']]);
  assert.deepEqual(rm[0].at, [30, 0, 38, 10], 'a removal points at the word now in its place');
  assert.deepEqual(diffWords(words('same words here'), words('same words here')), []);
  assert.deepEqual(brief(diffWords(words('a b c d'), words('x b y d'))), [['changed', 'a', 'x'], ['changed', 'c', 'y']]);
  assert.deepEqual(brief(diffWords([], words('new text'))), [['added', '', 'new text']]);
});

test('diff (Arabic): logical order, the real text shown; tatweel and digit script are not changes; tashkeel optional', () => {
  assert.deepEqual(brief(diffWords(words('يبدأ العقد في ١٥ مارس'), words('يبدأ العقد في ٣٠ مارس'))), [['changed', '١٥', '٣٠']]);
  assert.deepEqual(diffWords(words('الشـروط الرسوم ٥٠٠'), words('الشروط الرسوم 500')), []);
  assert.deepEqual(brief(diffWords(words('إنهاء هذا العقد'), words('إنهاء العقد'))), [['removed', 'هذا', '']]);
  assert.deepEqual(brief(diffWords(words('كَتَبَ الولد'), words('كتب الولد'))), [['changed', 'كَتَبَ', 'كتب']]);
  assert.deepEqual(diffWords(words('كَتَبَ الولد'), words('كتب الولد'), { tashkeel: true }), []);
});

test('pages: same count pairs by position; otherwise by shared words, with added and removed pages', () => {
  const p = (s) => words(s);
  assert.deepEqual(alignPages([p('a'), p('b')], [p('x'), p('y')]), [[0, 0], [1, 1]]);
  assert.deepEqual(alignPages([p('one two three'), p('four five six')], [p('one two three'), p('four five six'), p('new page here')]), [[0, 0], [1, 1], [null, 2]]);
  assert.deepEqual(alignPages([p('one two three'), p('gone page words'), p('four five six')], [p('one two three'), p('four five six')]), [[0, 0], [1, null], [2, 1]]);
  assert.deepEqual(alignPages([p('one two three'), p('four five six')], [p('new first page'), p('one two three'), p('four five seven')]), [[null, 0], [0, 1], [1, 2]]);
  const r = compare([p('text here'), []], [p('text here'), p('scan')]);
  assert.deepEqual(r.map((x) => [x.old, x.new, x.noText, x.changes.length]), [[0, 0, false, 0], [1, 1, true, 0]]);
});

const fixture = (f) => m.Document.openDocument(fs.readFileSync(new URL('../fixtures/' + f, import.meta.url)), 'application/pdf');
const read = (f) => { const d = fixture(f); return [...Array(d.countPages())].map((_, i) => pageWords(d.loadPage(i))); };
const summary = (a, b) => compare(read(a), read(b), { tashkeel: true }).flatMap((p) => p.old == null ? [[p.new + 1, 'page added']] : p.new == null ? [[p.old + 1, 'page removed']] : p.changes.map((c) => [p.new + 1, c.kind, c.was, c.now]));

test('fixtures (English): the known changes and nothing else', () => {
  assert.deepEqual(summary('compare-en-1.pdf', 'compare-en-2.pdf'), [[1, 'changed', '15', '30'], [1, 'added', '', 'Late payment adds a fee.'], [2, 'removed', 'written', ''], [3, 'page added']]);
});

test('fixtures (Arabic): words read in reading order, digits not reversed; the known changes only', () => {
  const w = read('compare-ar-1.pdf')[0].slice(2, 9); // the second line (after the two-word title)
  assert.deepEqual(w.map((x) => x.text), ['يبدأ', 'هذا', 'العقد', 'في', '١٥', 'مارس', '٢٠٢٦.']);
  assert.ok(w.every((x, i, all) => !i || x.box[0] < all[i - 1].box[0]), 'boxes run right to left');
  assert.deepEqual(summary('compare-ar-1.pdf', 'compare-ar-2.pdf'), [[1, 'changed', '١٥', '٣٠'], [1, 'added', '', 'التأخير يضيف رسوما.'], [2, 'removed', 'هذا', ''], [3, 'page added']]);
});
