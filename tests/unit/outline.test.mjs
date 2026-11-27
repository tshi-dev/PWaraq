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
