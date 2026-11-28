// Tesseract (WebAssembly) reading a page picture. tesseract.js runs the recognition in a web worker of its own; its files
// (copied into public/ocr by tools/get-ocr.mjs) are all local, nothing is fetched from the internet. The pure parts
// (linesOf, mergePasses) are shared with tools/ocr-accuracy.mjs, which measures the same pipeline in Node.
import type { Line, Word } from './engine/ocr';
import { shrink, turn, type Gray } from './ocr-clean.ts';

const base = (import.meta.env?.BASE_URL ?? '/') + 'ocr'; // the website serves the app under /app/ (Node tests have no import.meta.env)
let loading: Promise<any> | null = null;
function load(): Promise<any> {
  return (loading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = base + '/tesseract.min.js';
    s.onload = () => resolve((globalThis as any).Tesseract);
    s.onerror = () => { loading = null; reject(new Error('OCR engine unavailable')); };
    document.head.append(s);
  }));
}

/** Tesseract's result as lines of words in reading order (pixels of the picture, from its top left). */
export function linesOf(data: any): Line[] {
  const lines: any[] = data.blocks?.flatMap((b: any) => b.paragraphs.flatMap((p: any) => p.lines)) ?? [];
  return lines.map((l) => ({ confidence: l.confidence, words: l.words.filter((w: any) => w.text.trim()).map((w: any): Word => ({ text: w.text.trim(), x0: w.bbox.x0, y0: w.bbox.y0, x1: w.bbox.x1, y1: w.bbox.y1 })) }))
    .filter((l) => l.words.length);
}

/** Two passes merged by position: where both read the same printed line, the surer one wins; lines only one pass found
 *  are kept. When the second pass (the one with English) finds two or more Latin words on 30 % of the lines, the page
 *  is bilingual and that pass is kept whole: the first (Arabic-only) pass cannot read its mixed lines. (A lone Latin
 *  "word" on an Arabic line is usually the English model misreading Arabic, so one does not count; the English model
 *  also reads scanned Arabic books as Latin junk, hence 30 %, not 10 %: measured 21 Oct on the real scanned set.) */
export function mergePasses(ara: Line[], eng: Line[]): Line[] {
  if (eng.filter((l) => l.words.filter((w) => /[A-Za-z]{2}/.test(w.text)).length >= 2).length >= eng.length * 0.3) return eng;
  const box = (l: Line) => ({ x0: Math.min(...l.words.map((w) => w.x0)), y0: Math.min(...l.words.map((w) => w.y0)), x1: Math.max(...l.words.map((w) => w.x1)), y1: Math.max(...l.words.map((w) => w.y1)) });
  const overlap = (a: Line, b: Line) => { // of the smaller line's area
    const p = box(a), q = box(b), w = Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0), h = Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0);
    return w > 0 && h > 0 ? (w * h) / Math.min((p.x1 - p.x0) * (p.y1 - p.y0), (q.x1 - q.x0) * (q.y1 - q.y0)) : 0;
  };
  const left = new Set(eng), out: Line[] = [];
  for (const a of ara) {
    const twins = eng.filter((e) => overlap(a, e) > 0.5);
    twins.forEach((e) => left.delete(e));
    const best = twins.reduce<Line | undefined>((b, e) => (b && b.confidence! >= e.confidence!) ? b : e, undefined);
    const numbers = /[\u0660-\u0669]/.test(a.words.map((w) => w.text).join()) && /[A-Za-z]/.test(best?.words.map((w) => w.text).join() ?? ''); // Arabic-Indic numbers read as Latin junk
    out.push(best && !numbers && best.confidence! > a.confidence! ? best : a);
  }
  return [...out, ...left].sort((a, b) => box(a).y0 - box(b).y0);
}

/** The Tesseract passes for the chosen languages: both → an Arabic-only pass, then Arabic + English, merged line by line
 *  (the surer reading wins; measured on tests/fixtures/ocr: 95 % of words right against 94 % for one ara+eng pass).
 *  `old`: Waraq's own model for old books and vowelled text (ara_old) instead of the stock one — on 413 real scans +6 words
 *  on vowelled text and old books, −0.1 on plain modern pages, so it is an opt-in, not the default. */
export function ocrPasses(ara: boolean, eng: boolean, old = false): string[] {
  const a = old ? 'ara_old' : 'ara';
  return ara && eng ? [a, a + '+eng'] : ara ? [a] : eng ? ['eng'] : [];
}

/** What a page needs from an engine: a whole-page read. */
export type PageEngine = { readGray(g: Gray, dpi: number, ruled?: boolean): Promise<Line[]> };

/** The lines in reading order. Tesseract hands over columns left to right; an Arabic page reads its columns (and a book's two
 *  facing pages) right to left. Lines wider than 60 % of the page (a headline, a title) are bands of their own and keep their
 *  place from top to bottom; between them a run of lines is split into columns by the overlap of their horizontal extents,
 *  the columns ordered right to left for an Arabic page and left to right otherwise, each from top to bottom. Fewer than
 *  two columns of at least three lines that stand side by side: the order is left as it came (a single column, a table,
 *  rows that alternate between a left and a right half). */
export function readingOrder(lines: Line[], pageW: number): Line[] {
  const box = (l: Line) => ({ l, x0: Math.min(...l.words.map((w) => w.x0)), x1: Math.max(...l.words.map((w) => w.x1)), y0: Math.min(...l.words.map((w) => w.y0)), y1: Math.max(...l.words.map((w) => w.y1)) });
  const items = lines.filter((l) => l.words.length).map(box).sort((a, b) => a.y0 - b.y0);
  const letters = lines.flatMap((l) => l.words.map((w) => w.text)).join('').replace(/[^\p{L}]/gu, ''), rtl = (letters.match(/[؀-ۿ]/g) ?? []).length > letters.length / 2;
  const out: Line[] = [];
  let band: typeof items = [];
  const flush = () => {
    const cols: { x0: number; x1: number; items: typeof items }[] = [];
    for (const it of band) {
      const hit = cols.filter((c) => Math.min(c.x1, it.x1) - Math.max(c.x0, it.x0) > 0.25 * Math.min(c.x1 - c.x0, it.x1 - it.x0));
      if (!hit.length) { cols.push({ x0: it.x0, x1: it.x1, items: [it] }); continue; }
      const first = hit[0]; first.items.push(it); first.x0 = Math.min(first.x0, it.x0); first.x1 = Math.max(first.x1, it.x1);
      for (const other of hit.slice(1)) { first.items.push(...other.items); first.x0 = Math.min(first.x0, other.x0); first.x1 = Math.max(first.x1, other.x1); cols.splice(cols.indexOf(other), 1); }
    }
    // columns stand side by side: most lines of each have a line of another column beside them (rows that alternate left
    // and right, as in a bilingual invoice, do not)
    const beside = (c: (typeof cols)[number]) => c.items.filter((a) => cols.some((o) => o !== c && o.items.some((b) => Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.5 * Math.min(a.y1 - a.y0, b.y1 - b.y0)))).length / c.items.length;
    const real = cols.filter((c) => c.items.length >= 3 && beside(c) >= 0.5);
    const ordered = real.length >= 2 && real.length === cols.length ? cols.sort((a, b) => (rtl ? b.x0 - a.x0 : a.x0 - b.x0)).flatMap((c) => c.items.sort((a, b) => a.y0 - b.y0)) : band;
    out.push(...ordered.map((i) => i.l)); band = [];
  };
  for (const it of items) { if (it.x1 - it.x0 > 0.6 * pageW) { flush(); out.push(it.l); } else band.push(it); }
  flush();
  return out;
}

/** A whole page: the first engine, the others merged in by line. (A second look at weak lines, cut out, enlarged and read as
 *  one line, was measured on 27 + 77 scanned pages and lost: 65.0 -> 61.2 % words, the surer-looking rereads of vowelled
 *  text were wrong more often than right — so it is not here.) */
export async function readPage(engines: PageEngine[], g: Gray, dpi: number, ruled = false): Promise<Line[]> {
  let lines = await engines[0].readGray(g, dpi, ruled);
  for (const e of engines.slice(1)) lines = mergePasses(lines, await e.readGray(g, dpi, ruled));
  return ruled ? lines : readingOrder(lines, g.w);
}

/** How many words of a reading look like words: Arabic words with the article (ال, وال, بال, لل…) and the commonest short
 *  Arabic and English words. Printed text read the right way up has plenty; read sideways or upside down it has hardly any,
 *  which Tesseract's own confidence does not show (it is as sure of rubbish as of words). */
export function plausible(lines: Line[]): number {
  const common = new Set(['في', 'من', 'على', 'إلى', 'الى', 'عن', 'أن', 'ان', 'إن', 'لا', 'ما', 'هذا', 'هذه', 'ذلك', 'التي', 'الذي', 'كان', 'كل', 'بعد', 'قد', 'ثم', 'أو', 'او', 'مع', 'the', 'and', 'of', 'to', 'in', 'for', 'is', 'on', 'that', 'with']);
  let n = 0;
  for (const l of lines) for (const w of l.words) { const t = w.text.normalize('NFC').replace(/[ً-ْـ]/g, '').replace(/[^\p{L}]/gu, '').toLowerCase(); if (common.has(t) || /^(?:وال|بال|كال|فال|لل|ال)\p{L}{2,}$/u.test(t)) n++; }
  return n;
}

/** The picture the right way up: a quick read of a half-size copy at each of the four orientations, counting plausible words.
 *  Tesseract reads a page turned a quarter one way about as well as upright (the other way, and upside down, it does not),
 *  so the counts come as two neighbouring orientations high; the page belongs to the first of the best such pair (ties: the
 *  one with more words of its own). A turn is kept only when that pair has at least 12 words and clearly more (a half
 *  again, +2) than the page as it is; an upright, sparse or tabular page is left alone. */
export async function upright(read: (g: Gray, dpi: number) => Promise<Line[]>, g: Gray, dpi: number): Promise<{ gray: Gray; quarter: number }> {
  const small = shrink(g, 2), hits: number[] = [];
  for (let q = 0; q < 4; q++) hits.push(plausible(await read(q ? turn(small, q) : small, dpi / 2)));
  const pair = (q: number) => hits[q] + hits[(q + 1) % 4];
  const best = [0, 1, 2, 3].reduce((b, q) => (pair(q) > pair(b) || (pair(q) === pair(b) && hits[q] > hits[b]) ? q : b), 0);
  return best && pair(best) >= 12 && pair(best) >= 1.4 * pair(0) + 2 ? { gray: turn(g, best), quarter: best } : { gray: g, quarter: 0 };
}

function toCanvas(g: Gray): HTMLCanvasElement {
  const canvas = document.createElement('canvas'); canvas.width = g.w; canvas.height = g.h;
  const ctx = canvas.getContext('2d')!, img = ctx.createImageData(g.w, g.h);
  for (let i = 0; i < g.px.length; i++) { img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = g.px[i]; img.data[i * 4 + 3] = 255; }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** A grey picture as PNG bytes (for the strong engine's request). */
export async function pngOf(g: Gray): Promise<Uint8Array> {
  const blob: Blob = await new Promise((r) => toCanvas(g).toBlob((b) => r(b!), 'image/png'));
  return new Uint8Array(await blob.arrayBuffer());
}

/** An OCR engine for `languages` (e.g. 'ara+eng'); `onRatio` gets how far the page being read has come (0..1). */
export async function startOcr(languages: string, onRatio: (ratio: number) => void) {
  const T = await load();
  const worker = await T.createWorker(languages, 1, {
    workerPath: base + '/worker.min.js', corePath: base, langPath: base, gzip: true, workerBlobURL: false, cacheMethod: 'none',
    logger: (m: { status: string; progress: number }) => { if (m.status === 'recognizing text') onRatio(m.progress); },
  });
  await worker.setParameters({ tessedit_pageseg_mode: '3', preserve_interword_spaces: '1' });
  return {
    /** `ruled`: a table or form page, read as one column of mixed sizes (psm 4) instead of auto layout (psm 3). */
    async read(image: HTMLCanvasElement, dpi: number, ruled = false): Promise<Line[]> {
      await worker.setParameters({ user_defined_dpi: String(Math.round(dpi)), tessedit_pageseg_mode: ruled ? '4' : '3' });
      return linesOf((await worker.recognize(image, {}, { blocks: true })).data);
    },
    /** Reads a grey picture (a canvas is made for it). */
    readGray(g: Gray, dpi: number, ruled = false): Promise<Line[]> { return this.read(toCanvas(g), dpi, ruled); },
    stop: () => worker.terminate(),
  };
}
