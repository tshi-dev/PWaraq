// Bookmarks survive every path that rebuilds the file: Extract, Split (ZIP), Edit page (in Organize and in Edit), and
// Edit → Whole document. The outline is read back from the saved bytes (English and Arabic titles).
import { test, expect, type Page } from '@playwright/test';
import * as m from '../../engine/mupdf-wasm/dist/mupdf.js';
import { unzip } from '../../src/lib/zip';
import { open, saved, fixture } from './helpers';

type O = { title?: string; page?: number; down?: O[] };
const tree = (list: O[]): unknown[] => list.map((o) => [o.title, o.page, ...(o.down ? [tree(o.down)] : [])]);
const outline = (b: Uint8Array) => tree(m.Document.openDocument(b, 'application/pdf').loadOutline() ?? []);
const EN = [['Introduction', 0], ['Chapter two', 1, [['Section 2.1', 2]]]], AR = [['المقدمة', 0], ['الفصل الثاني', 1]];

async function organize(page: Page, f: string) {
  await open(page, fixture(f));
  await page.getByRole('button', { name: 'Organize' }).click();
  await expect(page.locator('.cell').first()).toBeVisible();
}
/** Adds a word on the open page editor and saves the page. */
async function editAndSave(page: Page, word: string) {
  await expect(page.locator('.editor .sheet .hit').first()).toBeAttached({ timeout: 20_000 });
  await page.getByRole('button', { name: 'Add text' }).click();
  const sheet = (await page.locator('.editor .sheet').boundingBox())!;
  await page.mouse.click(sheet.x + sheet.width / 2, sheet.y + sheet.height * 0.8);
  await page.keyboard.type(word);
  await page.getByRole('button', { name: 'Save page' }).click();
}

test('extract keeps the bookmarks of the extracted pages, moved to them (EN + AR)', async ({ page }) => {
  await organize(page, 'outline-en.pdf');
  await page.locator('.cell').nth(1).click();
  await page.locator('.cell').nth(2).click({ modifiers: ['Shift'] });
  expect(outline((await saved(page, () => page.getByRole('button', { name: 'Extract' }).click())).bytes)).toEqual([['Chapter two', 0, [['Section 2.1', 1]]]]);

  await organize(page, 'outline-ar.pdf');
  await page.locator('.cell').nth(1).click();
  expect(outline((await saved(page, () => page.getByRole('button', { name: 'Extract' }).click())).bytes)).toEqual([['الفصل الثاني', 0]]);
});

test('split: each file keeps the bookmarks that point into it (every 2 pages EN, each page AR)', async ({ page }) => {
  await organize(page, 'outline-en.pdf');
  await page.getByRole('button', { name: 'Split', exact: true }).click();
  await page.getByRole('spinbutton', { name: 'A new file every' }).fill('2');
  let parts = Object.values(unzip((await saved(page, () => page.getByRole('button', { name: 'Split and save' }).click())).bytes));
  expect(parts.map(outline)).toEqual([[['Introduction', 0], ['Chapter two', 1]], [['Section 2.1', 0]]]);

  await organize(page, 'outline-ar.pdf');
  await page.getByRole('button', { name: 'Split', exact: true }).click();
  await page.getByLabel('Each page its own file').check();
  parts = Object.values(unzip((await saved(page, () => page.getByRole('button', { name: 'Split and save' }).click())).bytes));
  expect(parts.map(outline)).toEqual([[['المقدمة', 0]], [['الفصل الثاني', 0]]]);
});

test('edit page in Organize: the edited page keeps its bookmark (EN + AR)', async ({ page }) => {
  test.setTimeout(90_000);
  for (const [f, at, want] of [['outline-en.pdf', 1, EN], ['outline-ar.pdf', 0, AR]] as const) {
    await organize(page, f);
    await page.locator('.cell').nth(at).click();
    await page.getByRole('button', { name: 'Edit page' }).click();
    await editAndSave(page, 'Waraq');
    await expect(page.locator('.cell').nth(at)).not.toHaveAttribute('data-src', `0:${at}`);
    expect(outline((await saved(page, () => page.getByRole('button', { name: 'Save' }).first().click())).bytes)).toEqual(want);
  }
});

test('edit page in Edit and Edit → Whole document keep the bookmarks (EN + AR)', async ({ page }) => {
  test.setTimeout(90_000);
  await open(page, fixture('outline-ar.pdf'));
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await editAndSave(page, 'ورق');
  await expect(page.getByText('Changed — not saved yet')).toBeVisible();
  expect(outline((await saved(page, () => page.getByRole('button', { name: 'Save' }).first().click())).bytes)).toEqual(AR);

  await open(page, fixture('outline-en.pdf'));
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByRole('tab', { name: 'Whole document' }).click();
  await page.getByRole('button', { name: 'Apply to all pages' }).click();
  await expect(page.getByText('Changed — not saved yet')).toBeVisible();
  expect(outline((await saved(page, () => page.getByRole('button', { name: 'Save' }).first().click())).bytes)).toEqual(EN);
});
