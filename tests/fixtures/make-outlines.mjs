// Makes two small PDFs with bookmarks (for combine keeps bookmarks):  node tests/fixtures/make-outlines.mjs
// outline-en.pdf: 3 pages "Guide one/two/three"; bookmarks Introduction (p1), Chapter two (p2) > Section 2.1 (p3).
// outline-ar.pdf: 2 pages "دليل ١/٢"; bookmarks المقدمة (p1), الفصل الثاني (p2).
import fs from 'node:fs';
import * as m from '../../engine/mupdf-wasm/dist/mupdf.js';
import { assemble } from '../../src/lib/engine/assemble.ts';

const here = (f) => new URL(f, import.meta.url);
const font = (f) => new m.Font(f, fs.readFileSync(here('../../public/fonts/' + f + '.ttf')));
const fonts = { regular: font('Tajawal-Regular'), bold: font('Tajawal-Bold') };
const page = (title) => ({ divider: { w: 595, h: 842, label: 'Waraq test', title } });
fs.writeFileSync(here('outline-en.pdf'), assemble(m, null, { items: ['Guide one', 'Guide two', 'Guide three'].map(page),
  bookmarks: [{ title: 'Introduction', at: 0 }, { title: 'Chapter two', at: 1, children: [{ title: 'Section 2.1', at: 2 }] }] }, () => fonts));
fs.writeFileSync(here('outline-ar.pdf'), assemble(m, null, { items: ['دليل ١', 'دليل ٢'].map(page),
  bookmarks: [{ title: 'المقدمة', at: 0 }, { title: 'الفصل الثاني', at: 1 }] }, () => fonts));
