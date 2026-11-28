// Bookmarks of the files that went into a new PDF (Organize / combine), moved to where their pages are now. Pure: no
// engine, tested in tests/unit/outline.test.mjs.

/** One bookmark of the new file: its title, the page it opens (0-based) and the bookmarks under it. */
export type Mark = { title: string; at: number; uri?: string; children?: Mark[] };
/** A bookmark as MuPDF reads it from a source file (`page` is 0-based in that file). */
type Node = { title?: string; page?: number; uri?: string; down?: Node[] };
/** Web and mail links are kept as they are; links into another file or scripts are dropped (they cannot follow their page). */
const web = (uri?: string) => !!uri && /^(https?:|mailto:)/i.test(uri);

/** `items`: the new file's pages in order (doc + page of the source; `was`: the page an edited page replaced); `files`: per source doc, its name and outline.
 *  A bookmark follows its page to where it is now (the first copy if the page is there twice); one whose page is gone
 *  is dropped, its own sub-bookmarks move up a level. When more than one file has bookmarks left, each file's
 *  bookmarks go under one entry named after the file; a single file's bookmarks stay as they are. */
export function combineOutlines(items: { doc?: number; page?: number; blank?: boolean; was?: { doc: number; page: number } }[], files: Map<number, { name: string; outline: Node[] | null }>): Mark[] {
  const where = new Map<string, number>(), first = new Map<number, number>();
  items.forEach((it, i) => {
    const { doc, page } = it.was ?? it; // an edited page opens the bookmarks of the page it replaced
    if (it.blank || doc === undefined || page === undefined) return;
    if (!where.has(`${doc}:${page}`)) where.set(`${doc}:${page}`, i);
    if (!first.has(doc)) first.set(doc, i);
  });
  const remap = (nodes: Node[], doc: number): Mark[] => nodes.flatMap((n) => {
    const kids = remap(n.down ?? [], doc), inside = !n.uri || n.uri.startsWith('#'); // MuPDF also gives a page for a link into another file
    if (web(n.uri)) return [{ title: n.title ?? '', at: 0, uri: n.uri, ...(kids.length ? { children: kids } : {}) }];
    const at = !inside || n.page === undefined ? undefined : where.get(`${doc}:${n.page}`);
    return at === undefined ? kids : [{ title: n.title ?? '', at, ...(kids.length ? { children: kids } : {}) }];
  });
  const kept = [...first.keys()].flatMap((doc) => {
    const f = files.get(doc), marks = f?.outline ? remap(f.outline, doc) : [];
    return marks.length ? [{ title: f!.name.replace(/\.pdf$/i, ''), at: first.get(doc)!, children: marks }] : [];
  });
  return kept.length > 1 ? kept : kept[0]?.children ?? [];
}
