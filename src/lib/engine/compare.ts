// Compare two versions of a document: the words of each page with their boxes, pages paired, and a word-level diff per
// pair. Pure (MuPDF passed in only for reading words) so the Node self-check (tests/unit/compare.test.mjs) runs the same
// code as the engine worker. Boxes are points from the page's top left (MuPDF's page space).
import type * as MuPDF from '../../../engine/mupdf-wasm/dist/mupdf.js';
import { isMark, isRtl, logicalOrder } from './bidi.ts';

export type Box = [number, number, number, number]; // x0, y0, x1, y1
export type Word = { text: string; box: Box };
export type Options = { tashkeel?: boolean }; // true: vowel marks (tashkeel) are ignored when matching
export type Change = { kind: 'changed' | 'added' | 'removed'; was: string; now: string; old: Box[]; new: Box[]; at?: Box };
export type Pair = { old: number | null; new: number | null; changes: Change[]; noText: boolean };

const SPACE = /\s/;
/** The words of a page in reading order. MuPDF reverses a right-to-left line as a whole (number runs come out backwards),
 *  so a line with Arabic is put back in visual order by position and read with the bidi algorithm. */
export function pageWords(page: MuPDF.Page): Word[] {
  const st = page.toStructuredText('preserve-whitespace'), out: Word[] = [];
  let line: { c: string; box: Box }[] = [];
  const flush = () => {
    let chars = line;
    if (chars.some((ch) => isRtl(ch.c.codePointAt(0)!))) {
      // one unit per glyph: the letters of a ligature share a box and stay in the order MuPDF gave them
      const units: { c: string; box: Box }[][] = [];
      for (const ch of chars) { const u = units[units.length - 1]; if (u && u[0].box.every((v, i) => Math.abs(v - ch.box[i]) < 0.01)) u.push(ch); else units.push([ch]); }
      units.sort((a, b) => a[0].box[0] + a[0].box[2] - b[0].box[0] - b[0].box[2]);
      chars = logicalOrder(units.map((u) => u[0].c.codePointAt(0)!)).order.flatMap((i) => units[i]);
    }
    let w: { c: string; box: Box }[] = [];
    const word = () => { if (w.length) out.push({ text: w.map((x) => x.c).join(''), box: [Math.min(...w.map((x) => x.box[0])), Math.min(...w.map((x) => x.box[1])), Math.max(...w.map((x) => x.box[2])), Math.max(...w.map((x) => x.box[3]))] }); w = []; };
    for (const ch of chars) if (SPACE.test(ch.c)) word(); else w.push(ch);
    word(); line = [];
  };
  st.walk({
    onChar(c, _o, _f, _s, q) { line.push({ c, box: [Math.min(q[0], q[2], q[4], q[6]), Math.min(q[1], q[3], q[5], q[7]), Math.max(q[0], q[2], q[4], q[6]), Math.max(q[1], q[3], q[5], q[7])] }); },
    endLine: flush,
  });
  st.destroy();
  return out;
}

/** A word as it is matched: compatibility forms folded (Arabic presentation forms become letters), tatweel and invisible
 *  direction marks dropped, Arabic-Indic and Persian digits read as 0-9, and with `tashkeel` the vowel marks dropped. */
export function normal(s: string, o: Options = {}): string {
  let r = s.normalize('NFKC').replace(/[ـ​-‏‪-‮⁦-⁩؜]/g, '')
    .replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) & 0xf));
  if (o.tashkeel) r = [...r].filter((c) => !isMark(c.codePointAt(0)!)).join('');
  // Known limit: many Word/Edge PDFs give Arabic ligatures back in drawing order («الله» as «هللا», lam-alef as alef-lam, some letters
  // split by spaces) — the same limit as Find and copy. Two versions from the same program and font match fine; the same text in two
  // different fonts can show false changes. Folding this needs the text layer fixed at the source (see PLAN: text extraction).
  return r;
}

/** Word-level changes from `a` (old) to `b` (new): the longest common subsequence of the matched forms; each run between
 *  equal words is one change (changed, added or removed) with the real text and the boxes on both pages. */
export function diffWords(a: Word[], b: Word[], o: Options = {}): Change[] {
  const x = a.map((w) => normal(w.text, o)), y = b.map((w) => normal(w.text, o));
  let s = 0, ea = x.length, eb = y.length;
  while (s < ea && s < eb && x[s] === y[s]) s++;
  while (ea > s && eb > s && x[ea - 1] === y[eb - 1]) { ea--; eb--; }
  // shortcut: plain O(n·m) table on what is left after the common start and end; a whole rewritten page of ~3000 words
  // needs ~36 MB here — switch to Myers' O(ND) if real documents get there
  const n = ea - s, m = eb - s, L = new Uint32Array((n + 1) * (m + 1)), at = (i: number, j: number) => i * (m + 1) + j;
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    L[at(i, j)] = x[s + i] === y[s + j] ? L[at(i + 1, j + 1)] + 1 : Math.max(L[at(i + 1, j)], L[at(i, j + 1)]);
  const out: Change[] = [];
  let i = 0, j = 0, run: { a: number[]; b: number[] } = { a: [], b: [] };
  const close = () => {
    if (!run.a.length && !run.b.length) return;
    const ow = run.a.map((k) => a[k]), nw = run.b.map((k) => b[k]);
    const near = run.b.length ? undefined : b[s + j] ?? b[s + j - 1]; // where removed words were, on the new page
    out.push({ kind: ow.length && nw.length ? 'changed' : nw.length ? 'added' : 'removed', was: ow.map((w) => w.text).join(' '), now: nw.map((w) => w.text).join(' '),
      old: ow.map((w) => w.box), new: nw.map((w) => w.box), ...(near ? { at: near.box } : {}) });
    run = { a: [], b: [] };
  };
  while (i < n || j < m) {
    if (i < n && j < m && x[s + i] === y[s + j]) { close(); i++; j++; }
    else if (j < m && (i >= n || L[at(i, j + 1)] >= L[at(i + 1, j)])) run.b.push(s + j++);
    else run.a.push(s + i++);
  }
  close();
  return out;
}

const likeness = (a: Set<string>, b: Set<string>) => { if (!a.size || !b.size) return 0; let k = 0; for (const w of a) if (b.has(w)) k++; return (2 * k) / (a.size + b.size); };

/** Which old page goes with which new page. The same number of pages: by position. Otherwise the order-keeping pairing
 *  with the most shared words (pages that share under 30 % of their words are not paired: added or removed). */
export function alignPages(a: Word[][], b: Word[][], o: Options = {}): [number | null, number | null][] {
  if (a.length === b.length) return a.map((_, i) => [i, i]);
  const sa = a.map((p) => new Set(p.map((w) => normal(w.text, o)))), sb = b.map((p) => new Set(p.map((w) => normal(w.text, o))));
  const n = a.length, m = b.length, S = [...Array(n + 1)].map(() => new Float64Array(m + 1)), sim = (i: number, j: number) => likeness(sa[i], sb[j]);
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) { const v = sim(i, j); S[i][j] = Math.max(S[i + 1][j], S[i][j + 1], v >= 0.3 ? S[i + 1][j + 1] + v : 0); }
  const out: [number | null, number | null][] = [];
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m) { const v = sim(i, j); if (v >= 0.3 && S[i][j] === S[i + 1][j + 1] + v) { out.push([i++, j++]); continue; } }
    if (j < m && (i >= n || S[i][j] === S[i][j + 1])) out.push([null, j++]); else out.push([i++, null]);
  }
  return out;
}

/** The whole comparison: every page pair with its changes. A pair where a side has no text (a scan) is marked `noText`. */
export function compare(a: Word[][], b: Word[][], o: Options = {}): Pair[] {
  return alignPages(a, b, o).map(([p, q]) => {
    const noText = p != null && q != null && (!a[p].length || !b[q].length);
    return { old: p, new: q, noText, changes: p != null && q != null && !noText ? diffWords(a[p], b[q], o) : [] };
  });
}
