// Two versions of a short agreement, English and Arabic, with known changes (Compare):  node tests/fixtures/make-compare.mjs
// v1 -> v2: the date 15 -> 30, a sentence added at the end of page 1, one word removed on page 2, page 3 added.
// The Arabic pair also differs only in ways that must NOT count: a tatweel (الشـروط / الشروط) and Arabic-Indic vs
// Western digits (٥٠٠ / 500).
import fs from 'node:fs';
import * as m from '../../engine/mupdf-wasm/dist/mupdf.js';
import { pageWriter } from '../../src/lib/engine/textpage.ts';

const here = (f) => new URL(f, import.meta.url);
const font = (f) => new m.Font(f, fs.readFileSync(here('../../public/fonts/' + f + '.ttf')));
const fonts = { regular: font('Tajawal-Regular'), bold: font('Tajawal-Bold') };

function pdf(pages, rtl) {
  const doc = new m.PDFDocument(), w = pageWriter(m, doc, fonts);
  for (const lines of pages) doc.insertPage(-1, w.add({ w: 595, h: 842, lines: lines.map((text, i) => ({ text, x: rtl ? 523 : 72, align: rtl ? 'right' : 'left', y: 100 + i * 40, size: i ? 14 : 20, bold: !i })) }));
  w.finish();
  return doc.saveToBuffer('compress').asUint8Array().slice();
}

const en1 = [
  ['Service agreement', 'This agreement starts on 15 March 2026.', 'The supplier delivers the goods every month.', 'Payment is due within thirty days.'],
  ['Terms', 'Either party may end this agreement with written notice.', 'The fee is 500 per month.'],
];
const en2 = [
  ['Service agreement', 'This agreement starts on 30 March 2026.', 'The supplier delivers the goods every month.', 'Payment is due within thirty days. Late payment adds a fee.'],
  ['Terms', 'Either party may end this agreement with notice.', 'The fee is 500 per month.'],
  ['Annex', 'Contact the office for questions.'],
];
const ar1 = [
  ['عقد خدمة', 'يبدأ هذا العقد في ١٥ مارس ٢٠٢٦.', 'يسلم المورد البضاعة كل شهر.', 'يستحق الدفع خلال ثلاثين يوما.'],
  ['الشـروط', 'يجوز لأي طرف إنهاء هذا العقد بإشعار مكتوب.', 'الرسوم ٥٠٠ في الشهر.'],
];
const ar2 = [
  ['عقد خدمة', 'يبدأ هذا العقد في ٣٠ مارس ٢٠٢٦.', 'يسلم المورد البضاعة كل شهر.', 'يستحق الدفع خلال ثلاثين يوما. التأخير يضيف رسوما.'],
  ['الشروط', 'يجوز لأي طرف إنهاء العقد بإشعار مكتوب.', 'الرسوم 500 في الشهر.'],
  ['ملحق', 'تواصل مع المكتب للأسئلة.'],
];
fs.writeFileSync(here('compare-en-1.pdf'), pdf(en1, false));
fs.writeFileSync(here('compare-en-2.pdf'), pdf(en2, false));
fs.writeFileSync(here('compare-ar-1.pdf'), pdf(ar1, true));
fs.writeFileSync(here('compare-ar-2.pdf'), pdf(ar2, true));
