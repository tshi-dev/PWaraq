<script lang="ts">
  // The document workspace: one task bar on top, thumbnails on the left, the page in the middle.
  import { isCancelled, type EnginePool } from '../lib/engine/pool';
  import { tick } from 'svelte';
  import { t, toggleLanguage, type Key } from '../lib/i18n.svelte';
  import ThemeButton from './ThemeButton.svelte';
  import { icon } from '../lib/icons.js';
  import Viewer from './Viewer.svelte';
  import Thumbnails from './Thumbnails.svelte';
  import Organize from './Organize.svelte';
  import PageEditor, { type Saved } from './PageEditor.svelte';
  import Sign from './Sign.svelte';
  import DocTools from './DocTools.svelte';
  import Redact from './Redact.svelte';
  import Forms from './Forms.svelte';
  import Ocr from './Ocr.svelte';
  import Comment from './Comment.svelte';
  import Compare from './Compare.svelte';
  import ScopeTabs from './ScopeTabs.svelte';
  import { setTask } from '../lib/crashlog';
  import FileName from './FileName.svelte';
  import SaveMenu from './SaveMenu.svelte';
  import HelpMenu from './HelpMenu.svelte';
  import { isDesktop } from '../lib/desktop';
  import { view } from '../lib/device.svelte';
  import MoreMenu from './MoreMenu.svelte';
  import type { ToolId } from '../lib/quicktools';

  let { pool, sizes, name, bytes, modified, password, task, at, extra, onOpen, onClose, onSave, onSaveAs, onReplace }: { pool: EnginePool; sizes: { w: number; h: number }[]; name: string; bytes: Uint8Array; modified: boolean; password?: string; task?: Key; at?: ToolId; extra?: File[];
    onOpen: () => void; onClose: () => void; onSave: () => void; onSaveAs: () => void; onReplace: (bytes: Uint8Array, password?: string, task?: Key) => Promise<void> } = $props();
  // svelte-ignore state_referenced_locally (a start-screen tile picks the first task; a new document is a new workspace)
  let mode = $state<'view' | 'organize' | 'edit' | 'sign' | 'convert' | 'protect' | 'redact' | 'forms' | 'ocr' | 'comment' | 'compare'>((task as 'view' | undefined) ?? 'view'), editScope = $state<'page' | 'document'>('page'), organize = $state<Organize>(), organized = $state(false), comment = $state<Comment>(), commented = $state(false), applying = $state(false);
  // leaving Organize applies its changes: the document is rebuilt and opened again in View
  async function task_(next: Key) {
    if (next === mode) return;
    if (next === 'organize' && mode === 'view') { mode = 'organize'; return; }
    if (mode === 'organize' && organized && organize) { applying = true; try { await replaceKept(await organize.build()); } catch (e) { if (!isCancelled(e)) alert(t('toolFailed')); } finally { applying = false; } }
    else if (mode === 'comment' && commented && comment) { applying = true; try { await replaceKept(await comment.build()); } catch (e) { if (!isCancelled(e)) alert(t('toolFailed')); } finally { applying = false; } }
    else mode = (['edit', 'organize', 'sign', 'convert', 'protect', 'redact', 'forms', 'ocr', 'comment', 'compare'].includes(next) ? next : 'view') as typeof mode;
  }
  // Edit: the page editor on the current page; saving puts the edited page in its place and opens the document again
  $effect(() => setTask(mode, [name])); // for the crash log (the file name is replaced there)
  let editPage = $state(1);
  async function edited(r: Saved) {
    applying = true;
    try { await replaceKept(await pool.build({ items: sizes.map((_, i) => (i === editPage - 1 ? { doc: r.doc, page: 0, was: { doc: 0, page: i } } : { doc: 0, page: i })), outlines: { 0: name } })); }
    finally { applying = false; }
  }
  // Organize/Comment/Edit results come out plain; they always get the file's own protection back (algorithm, open password, limits).
  // Before beta 7 this needed the owner password, so a file opened with its open password, or a limits-only file, was saved unprotected.
  async function replaceKept(out: Uint8Array) { await onReplace(await pool.keep(out), password); }
  async function save(as = false) {
    if ((mode === 'edit' && editScope === 'page') || mode === 'sign') return; // the editor / signing mode saves its page first (Save page)
    if (mode === 'organize' && organized && organize) { applying = true; try { await replaceKept(await organize.build()); } catch (e) { if (!isCancelled(e)) alert(t('toolFailed')); return; } finally { applying = false; } }
    if (mode === 'comment' && commented && comment) { applying = true; try { await replaceKept(await comment.build()); } catch (e) { if (!isCancelled(e)) alert(t('toolFailed')); return; } finally { applying = false; } }
    if (as) onSaveAs(); else onSave();
  }
  let viewer = $state() as Viewer;
  async function showPage(n: number) { mode = 'view'; await tick(); setTimeout(() => viewer?.goTo(n), 150); } // a page link in the report
  let current = $state(1);
  let showThumbs = $state(true);
  let pageInput = $state('1');
  $effect(() => { pageInput = String(current); });
  const tasks: Key[] = ['view', 'organize', 'edit', 'convert', 'sign', 'protect', 'redact', 'forms', 'ocr', 'comment'];
  // narrow windows: the four rarest tasks go under "More ▾" (the desktop app needs room for its window buttons)
  let width = $state(1366), moreOpen = $state(false), taskOpen = $state(false), zoomOpen = $state(false);
  const compact = $derived(width < (isDesktop ? 1360 : 1240)), shown = $derived(compact ? tasks.slice(0, 6) : tasks), hidden = $derived(compact ? tasks.slice(6) : []);
  const slim = $derived(view.narrow || width < (isDesktop ? 1160 : 1000)); // below this the whole bar does not fit: one task menu and the Save + More pair, as on a phone
  const pending = $derived(organized || commented);

  // Find: every page is searched in the background (heavy pages take seconds); matches appear as they come in.
  let findOpen = $state(false), query = $state(''), hits = $state<{ page: number; rects: number[][] }[]>([]), active = $state(0), searching = $state(false);
  let findInput = $state<HTMLInputElement>(), searchRun = 0, findTimer: ReturnType<typeof setTimeout>;
  async function search(q: string) {
    const run = ++searchRun; hits = []; active = 0; viewer?.showHits([], 0);
    if (q.trim().length < 2) return;
    searching = true;
    await Promise.all(sizes.map(async (_, page) => {
      try {
        const found: number[][][] = await pool.run({ op: 'search', page, priority: 4, key: 'search' + page, args: { query: q } });
        if (run !== searchRun || !found.length) return;
        const add = found.map((quads) => ({ page, rects: quads.map((q) => { const xs = [q[0], q[2], q[4], q[6]], ys = [q[1], q[3], q[5], q[7]]; return [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]; }) }));
        hits = [...hits, ...add].sort((a, b) => a.page - b.page);
        viewer?.showHits(hits, active);
      } catch {}
    }));
    if (run === searchRun) searching = false;
  }
  function step(d: number) { if (!hits.length) return; active = (active + d + hits.length) % hits.length; viewer?.showHits(hits, active); }

  function onKey(e: KeyboardEvent) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); return; }
    if (mode !== 'view') return;
    if (e.key === 'F4') { e.preventDefault(); showThumbs = !showThumbs; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); findOpen = true; setTimeout(() => findInput?.focus()); }
  }
  function go() { const n = Math.min(sizes.length, Math.max(1, Number(pageInput) || 1)); viewer.goTo(n); }
</script>

<svelte:window onkeydown={onKey} bind:innerWidth={width} />
<div class="ws">
  <header class="bar" data-tauri-drag-region>
    <img src="/brand-mark.svg" alt="" width="28" height="28" />
    <FileName {name} fill={false} />
    <span class="mod" title={modified || pending ? t('modified') : undefined}>{#if modified || pending}<span class="dot"></span><span class="sr">{t('modified')}</span>{/if}</span>
    {#if slim}
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <nav class="tasks phone" aria-label={t('tasksMenu')} onfocusout={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) taskOpen = false; }} onkeydown={(e) => { if (e.key === 'Escape') taskOpen = false; }}>
      <button class="task on" aria-expanded={taskOpen} aria-haspopup="menu" disabled={applying} onclick={() => (taskOpen = !taskOpen)}>{t(mode)} ▾</button>
      {#if taskOpen}
        <div class="moremenu" role="menu">
          {#each tasks as task}
            <button class="task" class:on={task === mode || (task === 'comment' && mode === 'compare')} role="menuitem" disabled={applying} onclick={() => { taskOpen = false; if (task === 'edit' && mode !== 'edit') editPage = current; task_(task); }}>{t(task)}</button>
          {/each}
        </div>
      {/if}
    </nav>
    {:else}
    <nav class="tasks" aria-label={t('tasksMenu')}>
      {#each shown as task}
        <button class="task" class:on={task === mode || (task === 'comment' && mode === 'compare')} disabled={applying} onclick={() => { if (task === 'edit' && mode !== 'edit') editPage = current; task_(task); }}>{t(task)}</button>
      {/each}
      {#if hidden.length}
        <span class="morewrap" onfocusout={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) moreOpen = false; }} onkeydown={(e) => { if (e.key === 'Escape') moreOpen = false; }} role="presentation">
          <button class="task" class:on={hidden.includes(mode as Key)} aria-expanded={moreOpen} aria-haspopup="menu" disabled={applying} onclick={() => (moreOpen = !moreOpen)}>{t('moreTasks')} ▾</button>
          {#if moreOpen}
            <div class="moremenu" role="menu">
              {#each hidden as task}
                <button class="task" class:on={task === mode} role="menuitem" disabled={applying} onclick={() => { moreOpen = false; task_(task); }}>{t(task)}</button>
              {/each}
            </div>
          {/if}
        </span>
      {/if}
    </nav>
    {/if}
    <span class="grow" data-tauri-drag-region></span>
    {#if slim}
    <span class="end">
      <SaveMenu {pool} {bytes} {name} {password} compact disabled={applying} primary={modified} saveOff={(mode === 'edit' && editScope === 'page') || mode === 'sign'} canShrink={!pending && mode !== 'sign' && !(mode === 'edit' && editScope === 'page')} shrinkNow={at === 'compress'}
        onSave={() => save()} onSaveAs={() => save(true)} />
      <MoreMenu>
        <button class="btn" onclick={onOpen}>{@html icon('upload')}{t('openShort')}</button>
        <button class="btn" onclick={onClose}>{@html icon('close')}{t('close')}</button>
        <ThemeButton />
        <button class="btn icon" onclick={toggleLanguage} title={t('language')} aria-label={t('language')}>{@html icon('language')}</button>
      </MoreMenu>
    </span>
    {:else}
    <span class="end">
      <SaveMenu {pool} {bytes} {name} {password} disabled={applying} primary={modified} saveOff={(mode === 'edit' && editScope === 'page') || mode === 'sign'} canShrink={!pending && mode !== 'sign' && !(mode === 'edit' && editScope === 'page')} shrinkNow={at === 'compress'}
        onSave={() => save()} onSaveAs={() => save(true)} />
      <button class="btn" onclick={onOpen} title={t('openShort')} aria-label={t('openShort')}>{@html icon('upload')}<span class="lbl">{t('openShort')}</span></button>
      <button class="btn" onclick={onClose} title={t('close')} aria-label={t('close')}>{@html icon('close')}<span class="lbl">{t('close')}</span></button>
      <ThemeButton />
      <HelpMenu />
      <button class="btn icon" onclick={toggleLanguage} title={t('language')} aria-label={t('language')}>{@html icon('language')}</button>
    </span>
    {/if}
  </header>
  {#if mode === 'edit' || mode === 'convert' || mode === 'protect'}
  <div class="orgwrap" class:scoped={mode === 'edit' && editScope === 'document'}>
    {#if applying}<p class="applying" role="status">{t('applying')}</p>{/if}
    {#if mode === 'edit' && editScope === 'document'}
      <div class="scopeband"><ScopeTabs bind:scope={editScope} /></div>
    {/if}
    {#if mode !== 'edit' || editScope === 'document'}
    <DocTools {pool} kind={mode === 'edit' ? 'stamp' : mode} {at} {sizes} {name} {bytes} {password} {onReplace} onGoto={showPage} />
    {:else}
    <PageEditor {pool} bind:scope={editScope} base={{ doc: 0, page: editPage - 1 }} label="{t('page')} {editPage} {t('of')} {sizes.length}" onSave={edited} onCancel={() => (mode = 'view')} />
    {/if}
  </div>
  {:else if mode === 'redact'}
  <div class="orgwrap">
    {#if applying}<p class="applying" role="status">{t('applying')}</p>{/if}
    <Redact {pool} {sizes} {bytes} {onReplace} />
  </div>
  {:else if mode === 'forms'}
  <div class="orgwrap">
    {#if applying}<p class="applying" role="status">{t('applying')}</p>{/if}
    <Forms {pool} {sizes} {bytes} {onReplace} />
  </div>
  {:else if mode === 'ocr'}
  <div class="orgwrap">
    {#if applying}<p class="applying" role="status">{t('applying')}</p>{/if}
    <Ocr {pool} {sizes} {bytes} {onReplace} />
  </div>
  {:else if mode === 'comment'}
  <div class="orgwrap">
    {#if applying}<p class="applying" role="status">{t('applying')}</p>{/if}
    <Comment bind:this={comment} bind:changed={commented} {pool} {sizes} {bytes} {password} onCompare={() => task_('compare')} />
  </div>
  {:else if mode === 'compare'}
  <div class="orgwrap">
    <Compare {pool} {sizes} {bytes} {name} {password} other={at === 'compare' ? extra?.[0] : undefined} onOcr={() => task_('ocr')} />
  </div>
  {:else if mode === 'sign'}
  <div class="orgwrap">
    <Sign {pool} first={{ name, bytes, sizes }} onDone={async (signed) => { if (signed) await onReplace(signed); else mode = 'view'; }} />
  </div>
  {:else if mode === 'organize'}
  <div class="orgwrap">
    {#if applying}<p class="applying" role="status">{t('applying')}</p>{/if}
    <Organize bind:this={organize} bind:changed={organized} {pool} {sizes} {name} {extra} {at} />
  </div>
  {:else}
  <div class="tools">
    <button class="btn icon" onclick={() => (showThumbs = !showThumbs)} title="{t('thumbnails')} (F4)" aria-label={t('thumbnails')} aria-pressed={showThumbs}>{@html icon('organize')}</button>
    <span class="sep"></span>
    <form class="pageno" onsubmit={(e) => { e.preventDefault(); go(); }}>
      <label class="sr" for="pageno">{t('page')}</label>
      <input id="pageno" class="num" bind:value={pageInput} inputmode="numeric" onblur={go} />
      <span class="num muted">{t('of')} {sizes.length}</span>
    </form>
    <span class="sep"></span>
    {#if width < 600}
      <span class="zoommenu" role="presentation" onfocusout={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) zoomOpen = false; }} onkeydown={(e) => { if (e.key === 'Escape') zoomOpen = false; }}>
        <button class="btn" aria-expanded={zoomOpen} aria-haspopup="menu" onclick={() => (zoomOpen = !zoomOpen)}>{t('zoom')} ▾</button>
        {#if zoomOpen}
          <div class="moremenu" role="menu">
            <button class="task" role="menuitem" onclick={() => { zoomOpen = false; viewer.zoomBy(1.25); }}>{t('zoomIn')}</button>
            <button class="task" role="menuitem" onclick={() => { zoomOpen = false; viewer.zoomBy(0.8); }}>{t('zoomOut')}</button>
            <button class="task" role="menuitem" onclick={() => { zoomOpen = false; viewer.zoomTo('width'); }}>{t('fitWidth')}</button>
            <button class="task" role="menuitem" onclick={() => { zoomOpen = false; viewer.zoomTo('page'); }}>{t('fitPage')}</button>
          </div>
        {/if}
      </span>
    {:else}
    <button class="btn icon" onclick={() => viewer.zoomBy(0.8)} title={t('zoomOut')} aria-label={t('zoomOut')}>−</button>
    <button class="btn" onclick={() => viewer.zoomTo('width')}>{t('fitWidth')}</button>
    <button class="btn" onclick={() => viewer.zoomTo('page')}>{t('fitPage')}</button>
    <button class="btn icon" onclick={() => viewer.zoomBy(1.25)} title={t('zoomIn')} aria-label={t('zoomIn')}>+</button>
    {/if}
    <span class="find" class:open={findOpen}>
      <button class="btn icon" onclick={() => { findOpen = !findOpen; if (findOpen) setTimeout(() => findInput?.focus()); }} title={t('find')} aria-label={t('find')}>{@html icon('search')}</button>
      {#if findOpen}
        <input bind:this={findInput} bind:value={query} type="search" placeholder={t('find')} aria-label={t('find')}
          oninput={() => { clearTimeout(findTimer); searching = query.trim().length >= 2; findTimer = setTimeout(() => search(query), 300); }}
          onkeydown={(e) => { if (e.key === 'Enter') { e.preventDefault(); step(e.shiftKey ? -1 : 1); } if (e.key === 'Escape') { findOpen = false; query = ''; search(''); } }} />
        <span class="num muted" aria-live="polite">{query.trim().length < 2 ? '' : hits.length ? `${active + 1} / ${hits.length}${searching ? '…' : ''}` : searching ? '…' : t('noResults')}</span>
      {/if}
    </span>
  </div>
  <div class="body" class:nothumbs={!showThumbs}>
    {#if showThumbs}<Thumbnails {pool} {sizes} {current} onGo={(n) => viewer.goTo(n)} />{/if}
    <main><Viewer bind:this={viewer} {pool} {sizes} bind:current /></main>
  </div>
  {/if}
</div>

<style>
  .ws { height: 100%; display: grid; grid-template-rows: auto auto 1fr; }
  .orgwrap { grid-row: 2 / 4; min-height: 0; position: relative; }
  .orgwrap.scoped { display: grid; grid-template-rows: auto 1fr; }
  .scopeband { display: flex; padding: var(--s-8) var(--s-16); background: var(--surface); border-bottom: 1px solid var(--line); }
  .applying { position: absolute; inset: 0; z-index: 2; margin: 0; display: grid; place-items: center; background: var(--veil); font-size: var(--fs-16); font-weight: 600; }
  .bar { display: flex; align-items: center; gap: var(--s-8); padding: var(--s-8) var(--s-16); background: var(--surface); border-bottom: 1px solid var(--line); min-width: 0; }
  :global(html[data-desktop]) .bar { padding-right: 156px; } /* room for the window buttons in the corner */
  .grow { flex: 1 1 0; min-width: 0; align-self: stretch; }
  .mod { display: flex; flex: none; width: 10px; } /* its room is always kept, so the tabs never move */
  .zoommenu { position: relative; display: flex; }
  .dot { width: 10px; height: 10px; border-radius: 50%; background: var(--green); }
  .tasks { display: flex; flex: 0 0 auto; gap: var(--s-8); margin-inline-start: var(--s-8); }
  .morewrap { position: relative; display: flex; }
  .moremenu { position: absolute; z-index: 30; top: calc(100% + var(--s-8)); inset-inline-start: 0; display: grid; gap: var(--s-8); min-width: 160px; padding: var(--s-8); border: 1px solid var(--line); border-radius: var(--r-12); background: var(--surface); box-shadow: var(--shadow); }
  .moremenu .task { text-align: start; }
  .task { min-height: var(--control); padding: 0 var(--s-12); border: 0; border-radius: var(--r-8); background: none; color: var(--muted); font-weight: 600; white-space: nowrap; }
  .task.on { background: var(--green-soft); color: var(--ink); box-shadow: inset 0 -2px 0 var(--green); }
  .task:disabled { opacity: .55; cursor: default; }
  @media (max-width: 1500px) { .task { padding: 0 var(--s-8); } .lbl { display: none; } } /* tighter task buttons, Open and Close as icons (still 36 px, 8 px apart) */
  .end { display: flex; gap: var(--s-8); }
  .tools { display: flex; align-items: center; gap: var(--s-8); padding: var(--s-8) var(--s-16); background: var(--surface); border-bottom: 1px solid var(--line); }
  .sep { width: 1px; height: 24px; background: var(--line); }
  .pageno { display: flex; align-items: center; gap: var(--s-8); }
  .pageno input { width: 56px; min-height: var(--control); text-align: center; border: 1px solid var(--line); border-radius: var(--r-8); background: var(--paper); }
  .muted { color: var(--muted); }
  .find { display: flex; align-items: center; gap: var(--s-8); margin-inline-start: auto; }
  .find input { width: 220px; min-height: var(--control); padding: 0 var(--s-12); border: 1px solid var(--line); border-radius: var(--r-8); background: var(--paper); }
  .body { display: grid; grid-template-columns: 168px 1fr; min-height: 0; }
  .body.nothumbs { grid-template-columns: 1fr; }
  main { min-width: 0; min-height: 0; }
  @media (max-width: 720px) { .body { grid-template-columns: 1fr; } .body :global(.thumbs) { display: none; } }
  @media (max-width: 600px) { .bar { gap: var(--s-8); padding-inline: var(--s-12); } .bar > img { flex: none; } .bar :global(.wrap:has(> .name)) { flex: 0 1 auto; min-width: 0; } .tasks { flex: 0 1 auto; min-width: 0; } .tools { flex-wrap: wrap; gap: var(--s-8); padding-inline: var(--s-12); } .find { margin-inline-start: 0; } .find input { width: 140px; } }
  .tasks.phone { position: relative; margin-inline-start: 0; }
  .tasks.phone > .task { background: var(--green-soft); }
</style>
