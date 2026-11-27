import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import * as m from '../../engine/mupdf-wasm/dist/mupdf.js';
import { open, saved, choose, fixture } from './helpers';

// Compare two versions (fixtures from tests/fixtures/make-compare.mjs): the listed changes exactly, the jump, the report.
const audit = fs.readFileSync(path.join(import.meta.dirname, '..', '..', 'tools', 'ui-audit.js'), 'utf8');
/** The annotations of the saved report: [page, type, contents]. */
function notes(bytes: Uint8Array) {
  const d = m.Document.openDocument(bytes, 'application/pdf'), out: [number, string, string][] = [];
  for (let i = 0; i < d.countPages(); i++) for (const a of (d.loadPage(i) as m.PDFPage).getAnnotations()) out.push([i + 1, a.getType(), a.getContents()]);
  return { pages: d.countPages(), out };
}

test('compare (English, desktop): changes listed, marked on both pages, jump, swap, report saved as comments', async ({ page }, info) => {
  await open(page, fixture('compare-en-1.pdf'));
  await page.getByRole('button', { name: 'Comment', exact: true }).click();
  await choose(page, async () => {
    await page.getByRole('button', { name: 'Compare with another version…' }).click();
    await page.getByRole('button', { name: 'Choose the other version' }).click();
  }, [fixture('compare-en-2.pdf')]);
  await expect(page.locator('.side .sum')).toHaveText('4 changes on 3 pages', { timeout: 20_000 });
  await expect(page.locator('.chg .what')).toHaveText(['‘15’ → ‘30’', 'Added ‘Late payment adds a fee.’', 'Removed ‘written’', 'Page 3 was added']);
  expect(await page.locator('.chg .pg').evaluateAll((els) => els.map((e) => e.textContent))).toEqual(['Page 1', 'Page 1', 'Page 2']);
  await expect(page.locator('.side')).toContainText('Only the text is compared, not pictures or layout.');
  await expect(page.locator('.sheet.old g.del[data-c]')).toHaveCount(2); // 15, written
  await expect(page.locator('.sheet.new g.ins[data-c]')).toHaveCount(2); // 30, the new sentence
  await expect(page.locator('.sheet.gap')).toHaveText('Page 3 was added');

  // the jump: the added page, then the removed word on page 2
  await page.locator('.chg').nth(3).click();
  await expect(page.locator('.sheet.gap')).toBeInViewport();
  await page.locator('.chg').nth(2).click();
  await expect(page.locator('g.del.on')).toBeInViewport();
  await expect(page.locator('.chg').nth(2)).toHaveAttribute('aria-current', 'true');
  await page.screenshot({ path: info.outputPath('compare-en-desktop.png') });
  await page.locator('.side').screenshot({ path: info.outputPath('compare-en-list.png') });

  // the report: the new version with every change as a comment
  const r = await saved(page, () => page.getByRole('button', { name: 'Save a report' }).click());
  expect(r.name).toBe('compare-en-2 - changes.pdf');
  expect(notes(r.bytes)).toEqual({ pages: 3, out: [[1, 'Highlight', '‘15’ → ‘30’'], [1, 'Highlight', 'Added ‘Late payment adds a fee.’'], [2, 'Text', 'Removed ‘written’'], [3, 'Text', 'Page 3 was added']] });

  // swapped: the page is now removed, the words go the other way
  await page.getByRole('button', { name: 'Swap old and new' }).click();
  await expect(page.locator('.side .sum')).toHaveText('4 changes on 3 pages');
  await expect(page.locator('.chg .what')).toHaveText(['‘30’ → ‘15’', 'Removed ‘Late payment adds a fee.’', 'Added ‘written’', 'Page 3 of the old version was removed']);
});

test('compare (Arabic, phone): quick tool with both files, tatweel and digit script ignored, jump, report', async ({ browser }, info) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, locale: 'ar-SA', baseURL: info.project.use.baseURL });
  const page = await ctx.newPage();
  await page.addInitScript(() => localStorage.setItem('waraq-lang', 'ar'));
  await page.goto('/');
  await choose(page, () => page.locator('.qt[data-tool=compare]').click(), [fixture('compare-ar-1.pdf'), fixture('compare-ar-2.pdf')]);
  await page.getByRole('button', { name: 'إظهار الخيارات' }).click();
  await expect(page.locator('.sum').first()).toHaveText('عدد التغييرات 4 في 3 من الصفحات', { timeout: 30_000 });
  await expect(page.locator('.chg .what')).toHaveText(['«١٥» ← «٣٠»', 'أُضيف «التأخير يضيف رسوما.»', 'حُذف «هذا»', 'أُضيفت الصفحة 3']);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect((await page.evaluate(audit) as { sample: unknown[] }).sample, 'phone list').toEqual([]);
  await page.screenshot({ path: info.outputPath('compare-ar-phone-list.png') });
  await page.locator('.chg').nth(2).click(); // removed word: the old version is shown, the sheet closes
  await expect(page.getByRole('tab', { name: 'النسخة القديمة' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('g.del.on')).toBeInViewport();
  expect((await page.evaluate(audit) as { sample: unknown[] }).sample, 'phone pages').toEqual([]);
  await page.waitForTimeout(600); // the sheet slides away and the smooth scroll ends (for the picture only)
  await page.screenshot({ path: info.outputPath('compare-ar-phone.png') });
  const r = await saved(page, () => page.getByRole('button', { name: 'احفظ تقريرًا' }).click());
  expect(notes(r.bytes)).toEqual({ pages: 3, out: [[1, 'Highlight', '«١٥» ← «٣٠»'], [1, 'Highlight', 'أُضيف «التأخير يضيف رسوما.»'], [2, 'Text', 'حُذف «هذا»'], [3, 'Text', 'أُضيفت الصفحة 3']] });
  await ctx.close();
});

test('compare: a page without text says so and offers Scan to text', async ({ page }) => {
  await open(page, fixture('scan.pdf'));
  await page.getByRole('button', { name: 'Comment', exact: true }).click();
  await choose(page, async () => {
    await page.getByRole('button', { name: 'Compare with another version…' }).click();
    await page.getByRole('button', { name: 'Choose the other version' }).click();
  }, [fixture('scan.pdf')]);
  await expect(page.locator('.side .sum')).toHaveText('No text changes found.', { timeout: 20_000 });
  await expect(page.locator('.chg .what').first()).toHaveText('This page has no text to compare. Run Scan to text first.');
  await expect(page.locator('.flag').first()).toBeVisible();
  await page.locator('.side .list .btn').first().click(); // Scan to text
  await expect(page.locator('.task.on')).toHaveText('OCR');
});
