<script lang="ts">
  // Compare: the open document (old) and another version (new) side by side; changed words marked on both pages and listed
  // in the panel (a click jumps to them). Only text is compared (words with their boxes, engine/compare.ts). "Save a report"
  // saves the new version with each change as a standard comment.
  import { onMount, tick } from 'svelte';
  import type { EnginePool } from '../lib/engine/pool';
  import type { Pair, Change, Word, Box } from '../lib/engine/compare';
  import type { Annot } from '../lib/engine/annots';
  import { t, type Key } from '../lib/i18n.svelte';
  import { icon } from '../lib/icons.js';
  import { lazyPage } from '../lib/lazy';
  import { pageZoom, autoScroll } from '../lib/touch';
  import { pickFiles, saveFile } from '../lib/store';
  import { view } from '../lib/device.svelte';
  import Sheet from './Sheet.svelte';

  let { pool, sizes, bytes, name, password, other, onOcr }: { pool: EnginePool; sizes: { w: number; h: number }[]; bytes: Uint8Array; name: string; password?: string; other?: File; onOcr: () => void } = $props();
  type Doc = { id: number; sizes: { w: number; h: number }[]; bytes: Uint8Array; name: string; words: Word[][] };
  let open = $state<Doc>(), second = $state<Doc>(), swap = $state(false), tashkeel = $state(true);
  let pairs = $state<Pair[]>([]), done = $state(false), busy = $state(false), error = $state(''), active = $state(-1), shown = $state<'old' | 'new'>('new'), sheetOpen = $state(false);
  let picker = $state<HTMLInputElement>(), runs = 0;
  // the versions the shown pairs were made from (set with the pairs, so a swap never draws old pairs on the other files)
  let older = $state<Doc>(), newer = $state<Doc>();

  const W0 = Math.max(240, Math.min(480, view.narrow ? innerWidth - 24 : (innerWidth - 340 - 72) / 2)); let W = $state(W0);
  const widest = $derived(Math.max(...sizes.map((s) => s.w), ...(second?.sizes ?? []).map((s) => s.w))), k = (_: number) => W / widest;
  const lazyOld = lazyPage(() => pool, 'cmpo', k, () => older?.id ?? 0), lazyNew = lazyPage(() => pool, 'cmpn', k, () => newer?.id ?? 0);

  const readWords = (id: number, n: number) => Promise.all([...Array(n)].map((_, page) => pool.run<Word[]>({ op: 'words', page, priority: 3, key: `cmpw${id}:${page}`, args: { doc: id } })));
  onMount(async () => {
    try { open = { id: 0, sizes, bytes, name, words: await readWords(0, sizes.length) }; } catch { error = t('toolFailed'); }
    if (other) load(other);
  });
  async function load(f: File) {
    busy = true; error = '';
    try {
      const b = new Uint8Array(await f.arrayBuffer()), r = await pool.add(b.slice());
      second = { id: r.id, sizes: r.sizes, bytes: b, name: f.name, words: await readWords(r.id, r.sizes.length) };
    } catch { error = t('cmpFailed'); }
    busy = false;
  }
  async function choose() {
    const [f] = await pickFiles({ accept: { 'application/pdf': ['.pdf'] }, fallback: () => picker?.click() });
    if (f) load(f.file);
  }
  // the comparison again when the versions, their order or the tashkeel option change (the words are read once)
  $effect(() => {
    const x = swap ? second : open, y = swap ? open : second, a = x?.words, b = y?.words, o = { tashkeel };
    if (!a || !b) return;
    const run = ++runs;
    busy = true; done = false; active = -1;
    pool.run<Pair[]>({ op: 'compare', priority: 0, args: { a: $state.snapshot(a), b: $state.snapshot(b), o } })
      .then((r) => { if (run === runs) { pairs = r; older = x; newer = y; done = true; } }, () => { if (run === runs) error = t('toolFailed'); }).finally(() => { if (run === runs) busy = false; });
  });

  // the list: one row per change, per added or removed page, and per page without text
  type Item = { pair: number; kind: 'change' | 'pageAdded' | 'pageRemoved' | 'noText'; change?: Change };
  const items = $derived(pairs.flatMap((p, pair): Item[] => p.old == null ? [{ pair, kind: 'pageAdded' }] : p.new == null ? [{ pair, kind: 'pageRemoved' }] : p.noText ? [{ pair, kind: 'noText' }] : p.changes.map((change) => ({ pair, kind: 'change', change }))));
  const changes = $derived(items.filter((i) => i.kind !== 'noText'));
  const summary = $derived.by(() => {
    const n = changes.length, p = new Set(changes.map((i) => i.pair)).size;
    return !n ? t('cmpNone') : n === 1 ? t('cmpSum11') : p === 1 ? t('cmpSumN1').replace('{n}', String(n)) : t('cmpSumNN').replace('{n}', String(n)).replace('{p}', String(p));
  });
  const cut = (s: string) => (s.length > 60 ? s.slice(0, 59) + '…' : s);
  /** The sentence of a row as parts; the document's own words are marked so they keep their own direction. */
  function phrase(it: Item): { text: string; doc?: boolean }[] {
    const p = pairs[it.pair], c = it.change;
    if (it.kind === 'pageAdded') return [{ text: t('cmpPageAdded').replace('{n}', String(p.new! + 1)) }];
    if (it.kind === 'pageRemoved') return [{ text: t('cmpPageRemoved').replace('{n}', String(p.old! + 1)) }];
    if (it.kind === 'noText') return [{ text: t('cmpNoText') }];
    const key: Key = c!.kind === 'changed' ? 'cmpChanged' : c!.kind === 'added' ? 'cmpAdded' : 'cmpRemoved';
    return t(key).split(/(\{a\}|\{b\})/).filter(Boolean).map((s) => (s === '{a}' ? { text: cut(c!.was), doc: true } : s === '{b}' ? { text: cut(c!.now), doc: true } : { text: s }));
  }
  const plain = (it: Item) => phrase(it).map((x) => x.text).join('');
  const pageOf = (it: Item) => { const p = pairs[it.pair]; return (p.new ?? p.old!) + 1; };
  // a page without text in the open document can be read with OCR (the other file cannot: it is not open for editing)
  const ocrable = (it: Item) => { const p = pairs[it.pair], n = newer?.id === 0 ? p.new : p.old; return n != null && !open!.words[n].length; };

  async function jump(n: number) {
    const it = items[n], p = pairs[it.pair];
    active = n;
    if (view.narrow) { shown = it.kind === 'pageRemoved' || (it.change && !it.change.new.length) || (it.kind === 'noText' && p.new == null) ? 'old' : 'new'; sheetOpen = false; }
    await tick();
    document.querySelector(`.cmp [data-c="${n}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  const bound = (bs: Box[]): [number, number, number, number] => [Math.min(...bs.map((b) => b[0])), Math.min(...bs.map((b) => b[1])), Math.max(...bs.map((b) => b[2])), Math.max(...bs.map((b) => b[3]))];
  async function report() {
    if (!newer) return;
    busy = true; error = '';
    try {
      const add: Annot[] = [], note = (page: number, at: Box, text: string, color = '#d93a3a') => add.push({ id: '', kind: 'note', page, color, note: text, rect: [Math.max(0, at[0]), Math.max(0, at[1] - 22), Math.max(0, at[0]) + 20, Math.max(0, at[1] - 22) + 20] });
      items.forEach((it) => {
        const p = pairs[it.pair], c = it.change, text = plain(it);
        if (it.kind === 'pageAdded') note(p.new!, [24, 46, 44, 66], text, '#f5c518');
        else if (it.kind === 'pageRemoved') { const next = pairs.slice(it.pair).find((q) => q.new != null) ?? [...pairs].reverse().find((q) => q.new != null); if (next) note(next.new!, [24, 46, 44, 66], text); }
        else if (c?.new.length) add.push({ id: '', kind: 'highlight', page: p.new!, color: '#f5c518', note: text, rect: bound(c.new), quads: c.new.map((b) => [b[0], b[1], b[2], b[1], b[0], b[3], b[2], b[3]]) });
        else if (c?.at) note(p.new!, c.at, text);
      });
      const out = await pool.tool<Uint8Array>('annotapply', { bytes: newer.bytes.slice(), remove: [], add, password: newer.id === 0 ? password : undefined });
      await saveFile(out, t('cmpFileName').replace('{name}', newer.name.replace(/\.pdf$/i, '')) + '.pdf');
    } catch { error = t('toolFailed'); }
    busy = false;
  }
  // which list rows mark something on a page: [row, change] for the page of this pair
  const marks = (pair: number) => items.map((it, n) => [n, it] as const).filter(([, it]) => it.pair === pair && it.change);
</script>

<input bind:this={picker} type="file" accept="application/pdf,.pdf" hidden onchange={(e) => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (f) load(f); }} />
<div class="cmp">
  <section class="pages" aria-label={t('pages')} use:autoScroll use:pageZoom={{ get: () => W, set: (v) => (W = v), min: W0 / 2, max: W0 * 3 }}>
    {#if !second}
      <div class="empty">
        <p>{t('cmpEmpty')}</p>
        <button class="btn primary" onclick={choose} disabled={busy}>{@html icon('upload')}{busy ? t('reading') : t('cmpChoose')}</button>
        {#if error}<p class="error" role="alert">{error}</p>{/if}
      </div>
    {:else}
      {#if view.narrow}
        <div class="tabs" role="tablist" aria-label={t('compare')}>
          <button role="tab" aria-selected={shown === 'old'} class:on={shown === 'old'} onclick={() => (shown = 'old')}>{t('cmpOld')}</button>
          <button role="tab" aria-selected={shown === 'new'} class:on={shown === 'new'} onclick={() => (shown = 'new')}>{t('cmpNew')}</button>
        </div>
      {:else}
        <div class="row heads" style="--w:{W}px">
          <p><b>{t('cmpOld')}</b> <bdi class="muted">{older?.name}</bdi></p>
          <p><b>{t('cmpNew')}</b> <bdi class="muted">{newer?.name}</bdi></p>
        </div>
      {/if}
      {#each pairs as p, pair (`${older?.id}:${pair}`)}
        <div class="row" style="--w:{W}px">
          {#each [['old', p.old], ['new', p.new]] as const as [side, n]}
            {#if !view.narrow || shown === side}
              {@const s = n == null ? null : (side === 'old' ? older : newer)!.sizes[n]}
              {@const lone = items.findIndex((it) => it.pair === pair && !it.change)}
              {#if s && n != null}
                <div class="sheet {side}" style="width:{s.w * k(0)}px;height:{s.h * k(0)}px" data-c={lone >= 0 ? lone : undefined} aria-label="{t(side === 'old' ? 'cmpOld' : 'cmpNew')}, {t('pageN').replace('{n}', String(n + 1))}" role="img">
                  {#if side === 'old'}<canvas use:lazyOld={[n, W]}></canvas>{:else}<canvas use:lazyNew={[n, W]}></canvas>{/if}
                  <svg viewBox="0 0 {s.w} {s.h}" width="100%" height="100%" aria-hidden="true">
                    {#each marks(pair) as [row, it]}
                      {@const bs = side === 'old' ? it.change!.old : it.change!.new}
                      <g class={side === 'old' ? 'del' : 'ins'} class:on={active === row} data-c={bs.length ? row : undefined}>
                        {#each bs as b}
                          <rect x={b[0] - 1} y={b[1] - 1} width={b[2] - b[0] + 2} height={b[3] - b[1] + 2} />
                          <line x1={b[0]} x2={b[2]} y1={side === 'old' ? (b[1] + b[3]) / 2 : b[3] + 0.5} y2={side === 'old' ? (b[1] + b[3]) / 2 : b[3] + 0.5} />
                        {/each}
                      </g>
                    {/each}
                  </svg>
                  {#if p.noText}<p class="flag">{t('cmpNoText')}</p>{/if}
                </div>
              {:else}
                {@const o = (side === 'old' ? newer : older)!.sizes[(side === 'old' ? p.new : p.old)!]}
                <div class="sheet gap {side}" style="width:{o.w * k(0)}px;height:{o.h * k(0)}px" data-c={lone}>
                  <p>{side === 'old' ? t('cmpPageAdded').replace('{n}', String(p.new! + 1)) : t('cmpPageRemoved').replace('{n}', String(p.old! + 1))}</p>
                </div>
              {/if}
            {/if}
          {/each}
        </div>
      {/each}
    {/if}
  </section>

  {#if view.narrow}
    <Sheet label={t('compare')} bind:open={sheetOpen}>
      {#snippet bar()}
        {#if done}<span class="sum short">{summary}</span>{/if}
        {#if second}<button class="btn primary" onclick={report} disabled={busy || !done}>{@html icon('download')}{t('cmpSave')}</button>{/if}
      {/snippet}
      {@render panel()}
    </Sheet>
  {:else}
    <aside class="side">
      <div class="ph"><h2>{t('compare')}</h2><p>{t('cmpHelp')}</p></div>
      {@render panel()}
      {#if second}
        <div class="pf">
          <button class="btn primary" onclick={report} disabled={busy || !done}>{@html icon('download')}{t('cmpSave')}</button>
          <p class="state">{t('cmpSaveHelp')}</p>
          {#if error}<p class="error" role="alert">{error}</p>{/if}
        </div>
      {/if}
    </aside>
  {/if}
</div>

{#snippet panel()}
  {#if second}
    <p class="sum" role="status">{busy && !done ? t('cmpWorking') : summary}</p>
    <p class="state">{t('cmpHonest')}</p>
    <button class="btn" onclick={() => (swap = !swap)} disabled={busy}>{@html icon('reverse')}{t('cmpSwap')}</button>
    <label class="switch"><input type="checkbox" bind:checked={tashkeel} disabled={busy} />{t('cmpTashkeel')}</label>
    {#if items.length}
      <h2>{t('cmpChanges')}</h2>
      <ul class="list">
        {#each items as it, n}
          <li>
            <button class="chg" class:on={active === n} aria-current={active === n} onclick={() => jump(n)}>
              {#if it.kind === 'change'}<span class="pg num">{t('pageN').replace('{n}', String(pageOf(it)))}</span>{/if}
              <span class="what" class:warn={it.kind === 'noText'}>{#each phrase(it) as part}{#if part.doc}<bdi dir="auto">{part.text}</bdi>{:else}{part.text}{/if}{/each}</span>
            </button>
            {#if it.kind === 'noText' && ocrable(it)}<button class="btn" onclick={onOcr}>{@html icon('ocr')}{t('qtOcr')}</button>{/if}
          </li>
        {/each}
      </ul>
    {/if}
    {#if error && view.narrow}<p class="error" role="alert">{error}</p>{/if}
  {/if}
{/snippet}

<style>
  .cmp { height: 100%; display: grid; grid-template-columns: 1fr var(--panel); min-height: 0; }
  .pages { display: flex; flex-direction: column; align-items: safe center; gap: var(--s-16); background: var(--canvas); padding: var(--s-24); overflow: auto; }
  .row { display: grid; grid-template-columns: var(--w) var(--w); gap: var(--s-24); align-items: start; justify-items: center; }
  .heads { position: sticky; top: calc(-1 * var(--s-24)); z-index: 2; margin: calc(-1 * var(--s-24)) 0 0; padding: var(--s-8) 0; background: var(--canvas); justify-items: start; }
  .heads p { margin: 0; display: flex; gap: var(--s-8); min-width: 0; }
  .heads bdi { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .muted, .state { color: var(--muted); }
  .sheet { position: relative; flex: none; background: var(--page); box-shadow: var(--shadow); scroll-margin: var(--s-48); }
  .sheet canvas { width: 100%; height: 100%; display: block; }
  .sheet svg { position: absolute; inset: 0; }
  .sheet.gap { display: grid; place-items: center; background: none; box-shadow: none; border: 1px dashed var(--line); border-radius: var(--r-8); color: var(--muted); padding: var(--s-16); text-align: center; }
  .sheet.gap p { margin: 0; }
  .del rect { fill: var(--danger); fill-opacity: .16; }
  .ins rect { fill: var(--green); fill-opacity: .2; }
  .del line { stroke: var(--danger); stroke-width: 1.2; }
  .ins line { stroke: var(--green); stroke-width: 1.2; }
  g.on rect { stroke-width: 1.5; fill-opacity: .32; }
  .del.on rect { stroke: var(--danger); }
  .ins.on rect { stroke: var(--green); }
  .flag { position: absolute; inset-inline: var(--s-16); top: var(--s-16); margin: 0; padding: var(--s-8) var(--s-12); border: 1px solid var(--line); border-radius: var(--r-8); background: var(--surface); color: var(--ink); }
  .empty { margin: auto; max-width: 420px; display: grid; gap: var(--s-16); justify-items: center; text-align: center; }
  .empty p { margin: 0; color: var(--muted); }
  .sum { margin: 0; font-size: var(--fs-16); font-weight: 600; }
  .state { margin: 0; font-size: var(--fs-12); }
  .switch { display: flex; align-items: center; gap: var(--s-8); min-height: var(--control); font-weight: 600; }
  .switch input { flex: none; width: 20px; height: 20px; accent-color: var(--green); }
  .list { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--s-8); }
  .list li { display: grid; gap: var(--s-8); }
  .chg { display: grid; gap: var(--s-4); width: 100%; min-height: var(--control); padding: var(--s-8) var(--s-12); border: 1px solid var(--line); border-radius: var(--r-8); background: var(--surface); text-align: start; color: var(--ink); }
  .chg:hover, .chg.on { border-color: var(--green); background: var(--green-soft); }
  .pg { font-size: var(--fs-12); color: var(--muted); }
  .what { overflow-wrap: anywhere; }
  .warn { color: var(--danger); }
  .error { margin: 0; color: var(--danger); }
  .tabs { display: flex; gap: var(--s-8); }
  .tabs button { min-height: var(--control); padding: 0 var(--s-16); border: 1px solid var(--line); border-radius: var(--r-8); background: var(--surface); font-weight: 600; color: var(--muted); }
  .tabs button.on { background: var(--green-soft); border-color: var(--green); color: var(--green-deep); }
  @media (max-width: 820px) {
    .cmp { grid-template-columns: 1fr; padding-bottom: calc(64px + env(safe-area-inset-bottom, 0px)); } /* the dock of the bottom sheet */
    .pages { padding: var(--s-12); }
    .row { grid-template-columns: var(--w); }
    .short { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--fs-14); }
  }
</style>
