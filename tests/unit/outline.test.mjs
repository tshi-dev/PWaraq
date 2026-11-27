// Bookmarks kept when files are combined in Organize:  node --test tests/unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as m from '../../engine/mupdf-wasm/dist/mupdf.js';
import { combineOutlines } from '../../src/lib/engine/outline.ts';
import { assemble } from '../../src/lib/engine/assemble.ts';

const en = [{ title: 'Introduction', page: 0 }, { title: 'Chapter two', page: 1, down: [{ title: 'Section 2.1', page: 2 }] }];
const ar = [{ title: 'المقدمة', page: 0 }, { title: 'الفصل الثاني', page: 1 }];
const files = new Map([[0, { name: 'Guide.pdf', outline: en }], [1, { name: 'دليل.pdf', outline: ar }]]);
const pages = (...p) => p.map(([doc, page]) => ({ doc, page }));

test('one file: its bookmarks stay as they are, following moved pages', () => {
  assert.deepEqual(combineOutlines(pages([0, 2], [0, 0], [0, 1]), new Map([[0, files.get(0)]])),
    [{ title: 'Introduction', at: 1 }, { title: 'Chapter two', at: 2, children: [{ title: 'Section 2.1', at: 0 }] }]);
});

test('a bookmark whose page was deleted is dropped; its sub-bookmarks move up', () => {
  assert.deepEqual(combineOutlines(pages([0, 0], [0, 2]), new Map([[0, files.get(0)]])),
    [{ title: 'Introduction', at: 0 }, { title: 'Section 2.1', at: 1 }]);
});

test('two files with bookmarks: each under its file name, in page order; blank and image pages count', () => {
  const items = [...pages([0, 0], [0, 1]), { blank: true }, ...pages([1, 1], [1, 0], [0, 2])];
  assert.deepEqual(combineOutlines(items, files), [
    { title: 'Guide', at: 0, children: [{ title: 'Introduction', at: 0 }, { title: 'Chapter two', at: 1, children: [{ title: 'Section 2.1', at: 5 }] }] },
    { title: 'دليل', at: 3, children: [{ title: 'المقدمة', at: 4 }, { title: 'الفصل الثاني', at: 3 }] },
  ]);
});

test('only one of the files has bookmarks left: no file entries', () => {
  assert.deepEqual(combineOutlines(pages([0, 1], [1, 0]), new Map([...files, [0, { name: 'x.pdf', outline: null }]])), [{ title: 'المقدمة', at: 1 }]);
  assert.deepEqual(combineOutlines(pages([0, 1]), files), [{ title: 'Chapter two', at: 0 }]);
  assert.deepEqual(combineOutlines([], files), []);
});

test('an edited page (a new source) keeps the bookmarks of the page it replaced; extract / split parts keep only their own', () => {
  const one = new Map([[0, files.get(0)]]);
  assert.deepEqual(combineOutlines([...pages([0, 0]), { doc: 7, page: 0, was: { doc: 0, page: 1 } }, ...pages([0, 2])], one),
    [{ title: 'Introduction', at: 0 }, { title: 'Chapter two', at: 1, children: [{ title: 'Section 2.1', at: 2 }] }]);
  assert.deepEqual(combineOutlines(pages([0, 1], [0, 2]), one), [{ title: 'Chapter two', at: 0, children: [{ title: 'Section 2.1', at: 1 }] }]);
  assert.deepEqual(combineOutlines(pages([0, 2]), one), [{ title: 'Section 2.1', at: 0 }]);
});

test('assemble writes the nested outline (Arabic intact) and later siblings at the right level', () => {
  const read = (f) => { const b = fs.readFileSync(new URL('../fixtures/' + f, import.meta.url)); return { doc: m.Document.openDocument(b, 'application/pdf'), bytes: b }; };
  const src = [read('outline-en.pdf'), read('outline-ar.pdf')];
  const bytes = assemble(m, (id) => src[id], { items: [...pages([1, 1], [0, 0], [0, 1], [0, 2], [1, 0])], outlines: { 0: 'Guide.pdf', 1: 'دليل.pdf' } });
  const tree = (list) => list.map((o) => [o.title, o.page, ...(o.down ? [tree(o.down)] : [])]);
  assert.deepEqual(tree(m.Document.openDocument(bytes, 'application/pdf').loadOutline()), [
    ['دليل', 0, [['المقدمة', 4], ['الفصل الثاني', 0]]],
    ['Guide', 1, [['Introduction', 1], ['Chapter two', 2, [['Section 2.1', 3]]]]],
  ]);
});

test('a bookmark into another file is dropped, not turned into a jump inside this file; web links are kept as they are', () => {
  const outline = [{ title: 'Other file', page: 1, uri: 'file:other.pdf#page=2&view=Fit' }, { title: 'Site', uri: 'https://www.pwaraq.com/' },
    { title: 'Inside', page: 0, uri: '#page=1' }, { title: 'Script', uri: 'javascript:app.alert(1)' }];
  assert.deepEqual(combineOutlines(pages([0, 1], [0, 0]), new Map([[0, { name: 'a.pdf', outline }]])),
    [{ title: 'Site', at: 0, uri: 'https://www.pwaraq.com/' }, { title: 'Inside', at: 1 }]);
});

test('a file with very many bookmarks is rebuilt without them instead of failing', () => {
  const src = new m.PDFDocument();
  for (let i = 0; i < 3; i++) src.insertPage(-1, src.addPage([0, 0, 200, 200], 0, null, ''));
  const it = src.outlineIterator();
  for (let i = 0; i < 9500; i++) it.insert({ title: 'B' + i, uri: src.formatLinkURI(new m.LinkDestination(0, i % 3, 'Fit')), open: false });
  const bytes = src.saveToBuffer('').asUint8Array().slice();
  const out = assemble(m, () => ({ doc: m.Document.openDocument(bytes, 'application/pdf'), bytes }), { items: pages([0, 2], [0, 0]), outlines: { 0: 'big.pdf' } });
  const back = m.Document.openDocument(out, 'application/pdf');
  assert.equal(back.countPages(), 2);
  assert.equal(back.loadOutline(), null);
});
