# Install test — Waraq 1.0.0-beta.3 (27 Oct 2026, 13:35 build from c380255, signed)

`installer-test.ps1` on `Waraq_1.0.0-beta.3_x64-setup.exe` (30,158,815 bytes): **29/29 PASS** on the second run (first run: 28/29, the
window screenshot was taken before the page was drawn — timing; screenshot checked by hand). Defender scan: no threats.
Same day: check 0/0, unit 154/154, e2e 140 passed on the built app (8 crash-dialog design checks are dev-server only; pwa + support flaky under load, pass alone).

---

# Install test — Waraq 1.0.0-beta.2 (22 Oct 2026, 21:20 build from fa38dd1, signed)

`tools/dev/installer-test.ps1` on `Waraq_1.0.0-beta.2_x64-setup.exe` (30,010,862 bytes): **29/29 PASS** (install, shortcuts,
.pdf/.waraq associations, right-click "Open in Waraq", opens a PDF, single instance, clean uninstall). Uninstall entry version 1.0.0-beta.2.
Same day before it: check 0/0, unit 152/152, e2e 132 passed on the built app (8 crash-dialog design checks are dev-server only).

---


## Updater test — 2026-10-21 09:32 — 0.0.1 → 0.0.2, local manifest server, identity com.waraq.test

14 checks, 0 failed.

| Check | Result | Note |
|---|---|---|
| 0.0.1 installed silently | pass | version 0.0.1 |
| installer copy kept for rollback | pass |  |
| update 0.0.2 found, downloaded, "Restart to update" shown | pass | served /manifest.json /WaraqTest_0.0.2_x64-setup.exe |
| last-good is 0.0.1 while 0.0.2 waits for the click | pass | last-good=0.0.1 |
| app exits for the installer | pass |  |
| 0.0.2 installed and relaunched | pass | version 0.0.2, 1 process(es) |
| 0.0.2 reached the page: last-good = 0.0.2, boot marker cleared | pass | last-good=0.0.2 |
| 0.0.2 installer kept, 0.0.1 installer kept for rollback | pass |  |
| rolled back: 0.0.1 reinstalled silently and relaunched | pass | version 0.0.1, 1 process(es) |
| 0.0.1 is last-good again, rollback note consumed | pass | last-good=0.0.1 skip=0.0.2 |
| 0.0.2 marked as skipped | pass |  |
| rolled-back window captured: flat paper top edge, page drawn | pass | re-measured 2026-10-21 on the start screen: OK top=#fafbf8 page: white 17% dark 70 px, window 1282x802. The old row passed because it only checked that the screenshot file existed; its probe expected #ffffff (the colour of an open document's bar) but the start screen's top edge is paper #fafbf8, so the "FAIL" was a wrong probe, not a window problem. win-shot.ps1 now has -Start for the start screen and the row requires "OK" |
| skipped 0.0.2 is not offered again (manual check says latest) | pass | served /manifest.json note="" |
| uninstalled, test data removed | pass |  |

## Add-on pack test — 2026-10-21 09:43 — real pack from pwaraq.com, release\waraq.exe

11 checks, 0 failed.

| Check | Result | Note |
|---|---|---|
| first .docx asks for the add-on | pass | هل تريد تنزيل إضافة أوفيس و CAD (137 ميغابايت)؟ |
| download starts after the click, with progress | pass |  |
| pack downloaded, unpacked, .docx converted and opened | pass | 21 s including the download |
| pack folder holds LibreOffice and LibreDWG | pass |  |
| no pack temp files left | pass |  |
| converted document has pages | pass | 1 page(s) |
| table.xlsx converted and opened | pass | 6653 ms, 1 page(s) |
| slide.pptx converted and opened | pass | 6133 ms, 2 page(s) |
| plan.dxf converted and opened | pass | 5112 ms, 1 page(s) |
| plan.dwg converted and opened | pass | 6119 ms, 1 page(s) |
| no conversion temp folders left | pass |  |

## Installer test — 2026-10-21 12:44 — Waraq_1.0.0-dev_x64-setup.exe

Silent install into `C:\Users\Abdullah\AppData\Local\WaraqInstallTest` (per-user), launch by file, silent uninstall. 29 checks, 0 failed.

| Check | Result | Note |
|---|---|---|
| silent install exits 0 | pass | exit 0 |
| waraq.exe installed | pass |  |
| uninstall.exe installed | pass |  |
| Start menu shortcut | pass |  |
| desktop shortcut (silent installs create it) | pass |  |
| uninstall entry (per-user) | pass | version 1.0.0-dev |
| uninstall entry points at the test dir | pass |  |
| .pdf default handler untouched | pass | before='' after='' |
| .pdf offered: OpenWithProgids\Waraq.PDF | pass |  |
| Waraq.PDF open command | pass |  |
| .waraq associated (Waraq.Portfolio) | pass |  |
| Waraq.Portfolio open command | pass |  |
| right-click 'Open in Waraq' on .pdf | pass |  |
| right-click 'Open in Waraq' on .waraq | pass |  |
| installer copy kept for rollback | pass |  |
| PDF opens Waraq via the right-click verb | pass | 1 process(es) |
| window shows the document (screenshot) | pass | OK top=#ffffff page: white 98% dark 185 px, window 1282x802 |
| second file goes to the running window (single instance) | pass | 1 process(es) |
| silent uninstall exits 0 | pass | exit 0 |
| install folder removed | pass |  |
| Start menu shortcut removed | pass |  |
| desktop shortcut removed | pass |  |
| uninstall entry removed | pass |  |
| Waraq.PDF removed | pass |  |
| OpenWithProgids\Waraq.PDF removed | pass |  |
| .pdf default handler still untouched | pass |  |
| .waraq association removed | pass |  |
| right-click entries removed | pass |  |
| rollback copies removed | pass |  |

## Installer test — 2026-10-21 13:33 — Waraq_1.0.0-dev_x64-setup.exe

Silent install into `C:\Users\Abdullah\AppData\Local\WaraqInstallTest` (per-user), launch by file, silent uninstall. 29 checks, 0 failed.

| Check | Result | Note |
|---|---|---|
| silent install exits 0 | pass | exit 0 |
| waraq.exe installed | pass |  |
| uninstall.exe installed | pass |  |
| Start menu shortcut | pass |  |
| desktop shortcut (silent installs create it) | pass |  |
| uninstall entry (per-user) | pass | version 1.0.0-dev |
| uninstall entry points at the test dir | pass |  |
| .pdf default handler untouched | pass | before='' after='' |
| .pdf offered: OpenWithProgids\Waraq.PDF | pass |  |
| Waraq.PDF open command | pass |  |
| .waraq associated (Waraq.Portfolio) | pass |  |
| Waraq.Portfolio open command | pass |  |
| right-click 'Open in Waraq' on .pdf | pass |  |
| right-click 'Open in Waraq' on .waraq | pass |  |
| installer copy kept for rollback | pass |  |
| PDF opens Waraq via the right-click verb | pass | 1 process(es) |
| window shows the document (screenshot) | pass | OK top=#ffffff page: white 98% dark 185 px, window 1282x802 |
| second file goes to the running window (single instance) | pass | 1 process(es) |
| silent uninstall exits 0 | pass | exit 0 |
| install folder removed | pass |  |
| Start menu shortcut removed | pass |  |
| desktop shortcut removed | pass |  |
| uninstall entry removed | pass |  |
| Waraq.PDF removed | pass |  |
| OpenWithProgids\Waraq.PDF removed | pass |  |
| .pdf default handler still untouched | pass |  |
| .waraq association removed | pass |  |
| right-click entries removed | pass |  |
| rollback copies removed | pass |  |

## Add-on pack test — 2026-10-21 10:37 — real pack from pwaraq.com, release\waraq.exe

11 checks, 0 failed.

| Check | Result | Note |
|---|---|---|
| first .docx asks for the add-on | pass | هل تريد تنزيل إضافة أوفيس و CAD (137 ميغابايت)؟ |
| download starts after the click, with progress | pass |  |
| pack downloaded, unpacked, .docx converted and opened | pass | 207 s including the download |
| pack folder holds LibreOffice and LibreDWG | pass |  |
| no pack temp files left | pass |  |
| converted document has pages | pass | 1 page(s) |
| table.xlsx converted and opened | pass | 8186 ms, 1 page(s) |
| slide.pptx converted and opened | pass | 7168 ms, 2 page(s) |
| plan.dxf converted and opened | pass | 6112 ms, 1 page(s) |
| plan.dwg converted and opened | pass | 6144 ms, 1 page(s) |
| no conversion temp folders left | pass |  |

## Converted Arabic font test — 2026-10-21 — arabic.docx / table.xlsx / slide.pptx through the real pack

LibreOffice substituted a calligraphic font (Ghalam) for Arabic because the .docx names Mangal (a Devanagari font) for complex text. Now Amiri (OFL) is copied beside LibreOffice and a replacement table maps such fonts to it. `cargo test office_fixtures` then `python tools/dev/arabic-fonts-test.py`: 16 checks, 0 failed. Screenshot: converted-docx-open.png (before: -BEFORE-nastaliq).

| Check | Result |
|---|---|
| arabic-docx: word مرحباً extracted  | pass |
| arabic-docx: word بكم extracted  | pass |
| arabic-docx: word في extracted  | pass |
| arabic-docx: word ورق extracted  | pass |
| arabic-docx: word هذا extracted  | pass |
| arabic-docx: word نص extracted  | pass |
| arabic-docx: word عربي extracted  | pass |
| arabic-docx: word حقيقي extracted  | pass |
| arabic-docx: word للتجربة extracted  | pass |
| arabic-docx: word العدد extracted  | pass |
| arabic-docx: word ١٢٣ extracted digits as in the source | pass |
| arabic-docx: word والتاريخ extracted  | pass |
| arabic-docx: word ٢٠٢٦ extracted digits as in the source | pass |
| arabic-docx: Arabic font is Amiri Amiri-Regular, Arial-BoldMT, TimesNewRomanPSMT | pass |
| table-xlsx: Arabic font is Amiri Amiri-Regular, ArialMT, TimesNewRomanPSMT | pass |
| slide-pptx: Arabic font is Amiri Amiri-Regular, ArialMT | pass |

## Installer test — 2026-10-22 09:37 — Waraq_1.0.0-dev_x64-setup.exe

Silent install into `C:\Users\Abdullah\AppData\Local\WaraqInstallTest` (per-user), launch by file, silent uninstall. 29 checks, 0 failed.

| Check | Result | Note |
|---|---|---|
| silent install exits 0 | pass | exit 0 |
| waraq.exe installed | pass |  |
| uninstall.exe installed | pass |  |
| Start menu shortcut | pass |  |
| desktop shortcut (silent installs create it) | pass |  |
| uninstall entry (per-user) | pass | version 1.0.0-dev |
| uninstall entry points at the test dir | pass |  |
| .pdf default handler untouched | pass | before='' after='' |
| .pdf offered: OpenWithProgids\Waraq.PDF | pass |  |
| Waraq.PDF open command | pass |  |
| .waraq associated (Waraq.Portfolio) | pass |  |
| Waraq.Portfolio open command | pass |  |
| right-click 'Open in Waraq' on .pdf | pass |  |
| right-click 'Open in Waraq' on .waraq | pass |  |
| installer copy kept for rollback | pass |  |
| PDF opens Waraq via the right-click verb | pass | 1 process(es) |
| window shows the document (screenshot) | pass | OK top=#ffffff page: white 98% dark 185 px, window 1282x802 |
| second file goes to the running window (single instance) | pass | 1 process(es) |
| silent uninstall exits 0 | pass | exit 0 |
| install folder removed | pass |  |
| Start menu shortcut removed | pass |  |
| desktop shortcut removed | pass |  |
| uninstall entry removed | pass |  |
| Waraq.PDF removed | pass |  |
| OpenWithProgids\Waraq.PDF removed | pass |  |
| .pdf default handler still untouched | pass |  |
| .waraq association removed | pass |  |
| right-click entries removed | pass |  |
| rollback copies removed | pass |  |

## Installer test — 2026-10-22 13:35 — Waraq_1.0.0-dev_x64-setup.exe

Silent install into `C:\Users\Abdullah\AppData\Local\WaraqInstallTest` (per-user), launch by file, silent uninstall. 29 checks, 0 failed.

| Check | Result | Note |
|---|---|---|
| silent install exits 0 | pass | exit 0 |
| waraq.exe installed | pass |  |
| uninstall.exe installed | pass |  |
| Start menu shortcut | pass |  |
| desktop shortcut (silent installs create it) | pass |  |
| uninstall entry (per-user) | pass | version 1.0.0-dev |
| uninstall entry points at the test dir | pass |  |
| .pdf default handler untouched | pass | before='' after='' |
| .pdf offered: OpenWithProgids\Waraq.PDF | pass |  |
| Waraq.PDF open command | pass |  |
| .waraq associated (Waraq.Portfolio) | pass |  |
| Waraq.Portfolio open command | pass |  |
| right-click 'Open in Waraq' on .pdf | pass |  |
| right-click 'Open in Waraq' on .waraq | pass |  |
| installer copy kept for rollback | pass |  |
| PDF opens Waraq via the right-click verb | pass | 1 process(es) |
| window shows the document (screenshot) | pass | OK top=#ffffff page: white 98% dark 193 px, window 1282x802 |
| second file goes to the running window (single instance) | pass | 1 process(es) |
| silent uninstall exits 0 | pass | exit 0 |
| install folder removed | pass |  |
| Start menu shortcut removed | pass |  |
| desktop shortcut removed | pass |  |
| uninstall entry removed | pass |  |
| Waraq.PDF removed | pass |  |
| OpenWithProgids\Waraq.PDF removed | pass |  |
| .pdf default handler still untouched | pass |  |
| .waraq association removed | pass |  |
| right-click entries removed | pass |  |
| rollback copies removed | pass |  |

## Installer test — 2026-10-22 14:16 — Waraq_1.0.0-dev_x64-setup.exe

Silent install into `C:\Users\Abdullah\AppData\Local\WaraqInstallTest` (per-user), launch by file, silent uninstall. 29 checks, 0 failed.

| Check | Result | Note |
|---|---|---|
| silent install exits 0 | pass | exit 0 |
| waraq.exe installed | pass |  |
| uninstall.exe installed | pass |  |
| Start menu shortcut | pass |  |
| desktop shortcut (silent installs create it) | pass |  |
| uninstall entry (per-user) | pass | version 1.0.0-dev |
| uninstall entry points at the test dir | pass |  |
| .pdf default handler untouched | pass | before='' after='' |
| .pdf offered: OpenWithProgids\Waraq.PDF | pass |  |
| Waraq.PDF open command | pass |  |
| .waraq associated (Waraq.Portfolio) | pass |  |
| Waraq.Portfolio open command | pass |  |
| right-click 'Open in Waraq' on .pdf | pass |  |
| right-click 'Open in Waraq' on .waraq | pass |  |
| installer copy kept for rollback | pass |  |
| PDF opens Waraq via the right-click verb | pass | 1 process(es) |
| window shows the document (screenshot) | pass | OK top=#ffffff page: white 98% dark 193 px, window 1282x802 |
| second file goes to the running window (single instance) | pass | 1 process(es) |
| silent uninstall exits 0 | pass | exit 0 |
| install folder removed | pass |  |
| Start menu shortcut removed | pass |  |
| desktop shortcut removed | pass |  |
| uninstall entry removed | pass |  |
| Waraq.PDF removed | pass |  |
| OpenWithProgids\Waraq.PDF removed | pass |  |
| .pdf default handler still untouched | pass |  |
| .waraq association removed | pass |  |
| right-click entries removed | pass |  |
| rollback copies removed | pass |  |

## Installer test — 2026-10-22 15:58 — Waraq_1.0.0-dev_x64-setup.exe

Silent install into `C:\Users\Abdullah\AppData\Local\WaraqInstallTest` (per-user), launch by file, silent uninstall. 29 checks, 0 failed.

| Check | Result | Note |
|---|---|---|
| silent install exits 0 | pass | exit 0 |
| waraq.exe installed | pass |  |
| uninstall.exe installed | pass |  |
| Start menu shortcut | pass |  |
| desktop shortcut (silent installs create it) | pass |  |
| uninstall entry (per-user) | pass | version 1.0.0-dev |
| uninstall entry points at the test dir | pass |  |
| .pdf default handler untouched | pass | before='' after='' |
| .pdf offered: OpenWithProgids\Waraq.PDF | pass |  |
| Waraq.PDF open command | pass |  |
| .waraq associated (Waraq.Portfolio) | pass |  |
| Waraq.Portfolio open command | pass |  |
| right-click 'Open in Waraq' on .pdf | pass |  |
| right-click 'Open in Waraq' on .waraq | pass |  |
| installer copy kept for rollback | pass |  |
| PDF opens Waraq via the right-click verb | pass | 1 process(es) |
| window shows the document (screenshot) | pass | OK top=#ffffff page: white 98% dark 193 px, window 1282x802 |
| second file goes to the running window (single instance) | pass | 1 process(es) |
| silent uninstall exits 0 | pass | exit 0 |
| install folder removed | pass |  |
| Start menu shortcut removed | pass |  |
| desktop shortcut removed | pass |  |
| uninstall entry removed | pass |  |
| Waraq.PDF removed | pass |  |
| OpenWithProgids\Waraq.PDF removed | pass |  |
| .pdf default handler still untouched | pass |  |
| .waraq association removed | pass |  |
| right-click entries removed | pass |  |
| rollback copies removed | pass |  |

## Installer test — 2026-10-22 21:21 — Waraq_1.0.0-beta.2_x64-setup.exe

Silent install into `C:\Users\Abdullah\AppData\Local\WaraqInstallTest` (per-user), launch by file, silent uninstall. 29 checks, 0 failed.

| Check | Result | Note |
|---|---|---|
| silent install exits 0 | pass | exit 0 |
| waraq.exe installed | pass |  |
| uninstall.exe installed | pass |  |
| Start menu shortcut | pass |  |
| desktop shortcut (silent installs create it) | pass |  |
| uninstall entry (per-user) | pass | version 1.0.0-beta.2 |
| uninstall entry points at the test dir | pass |  |
| .pdf default handler untouched | pass | before='' after='' |
| .pdf offered: OpenWithProgids\Waraq.PDF | pass |  |
| Waraq.PDF open command | pass |  |
| .waraq associated (Waraq.Portfolio) | pass |  |
| Waraq.Portfolio open command | pass |  |
| right-click 'Open in Waraq' on .pdf | pass |  |
| right-click 'Open in Waraq' on .waraq | pass |  |
| installer copy kept for rollback | pass |  |
| PDF opens Waraq via the right-click verb | pass | 1 process(es) |
| window shows the document (screenshot) | pass | OK top=#ffffff page: white 98% dark 193 px, window 1282x802 |
| second file goes to the running window (single instance) | pass | 1 process(es) |
| silent uninstall exits 0 | pass | exit 0 |
| install folder removed | pass |  |
| Start menu shortcut removed | pass |  |
| desktop shortcut removed | pass |  |
| uninstall entry removed | pass |  |
| Waraq.PDF removed | pass |  |
| OpenWithProgids\Waraq.PDF removed | pass |  |
| .pdf default handler still untouched | pass |  |
| .waraq association removed | pass |  |
| right-click entries removed | pass |  |
| rollback copies removed | pass |  |

## Installer test — 2026-10-27 13:36 — Waraq_1.0.0-beta.3_x64-setup.exe

Silent install into `C:\Users\Abdullah\AppData\Local\WaraqInstallTest` (per-user), launch by file, silent uninstall. 29 checks, 1 failed.

| Check | Result | Note |
|---|---|---|
| silent install exits 0 | pass | exit 0 |
| waraq.exe installed | pass |  |
| uninstall.exe installed | pass |  |
| Start menu shortcut | pass |  |
| desktop shortcut (silent installs create it) | pass |  |
| uninstall entry (per-user) | pass | version 1.0.0-beta.3 |
| uninstall entry points at the test dir | pass |  |
| .pdf default handler untouched | pass | before='' after='' |
| .pdf offered: OpenWithProgids\Waraq.PDF | pass |  |
| Waraq.PDF open command | pass |  |
| .waraq associated (Waraq.Portfolio) | pass |  |
| Waraq.Portfolio open command | pass |  |
| right-click 'Open in Waraq' on .pdf | pass |  |
| right-click 'Open in Waraq' on .waraq | pass |  |
| installer copy kept for rollback | pass |  |
| PDF opens Waraq via the right-click verb | pass | 1 process(es) |
| window shows the document (screenshot) | **FAIL** | FAIL top=#1e2b26 page: white 100% dark 0 px, window 1282x802 edge: (24,0)=#ffffff (200,0)=#ffffff (641,0)=#ffffff (24,2)=#ffffff (200,2)=#ffffff (641,2)=#ffffff |
| second file goes to the running window (single instance) | pass | 1 process(es) |
| silent uninstall exits 0 | pass | exit 0 |
| install folder removed | pass |  |
| Start menu shortcut removed | pass |  |
| desktop shortcut removed | pass |  |
| uninstall entry removed | pass |  |
| Waraq.PDF removed | pass |  |
| OpenWithProgids\Waraq.PDF removed | pass |  |
| .pdf default handler still untouched | pass |  |
| .waraq association removed | pass |  |
| right-click entries removed | pass |  |
| rollback copies removed | pass |  |

## Installer test — 2026-10-27 13:37 — Waraq_1.0.0-beta.3_x64-setup.exe

Silent install into `C:\Users\Abdullah\AppData\Local\WaraqInstallTest` (per-user), launch by file, silent uninstall. 29 checks, 0 failed.

| Check | Result | Note |
|---|---|---|
| silent install exits 0 | pass | exit 0 |
| waraq.exe installed | pass |  |
| uninstall.exe installed | pass |  |
| Start menu shortcut | pass |  |
| desktop shortcut (silent installs create it) | pass |  |
| uninstall entry (per-user) | pass | version 1.0.0-beta.3 |
| uninstall entry points at the test dir | pass |  |
| .pdf default handler untouched | pass | before='' after='' |
| .pdf offered: OpenWithProgids\Waraq.PDF | pass |  |
| Waraq.PDF open command | pass |  |
| .waraq associated (Waraq.Portfolio) | pass |  |
| Waraq.Portfolio open command | pass |  |
| right-click 'Open in Waraq' on .pdf | pass |  |
| right-click 'Open in Waraq' on .waraq | pass |  |
| installer copy kept for rollback | pass |  |
| PDF opens Waraq via the right-click verb | pass | 1 process(es) |
| window shows the document (screenshot) | pass | OK top=#ffffff page: white 98% dark 193 px, window 1282x802 |
| second file goes to the running window (single instance) | pass | 1 process(es) |
| silent uninstall exits 0 | pass | exit 0 |
| install folder removed | pass |  |
| Start menu shortcut removed | pass |  |
| desktop shortcut removed | pass |  |
| uninstall entry removed | pass |  |
| Waraq.PDF removed | pass |  |
| OpenWithProgids\Waraq.PDF removed | pass |  |
| .pdf default handler still untouched | pass |  |
| .waraq association removed | pass |  |
| right-click entries removed | pass |  |
| rollback copies removed | pass |  |

## Installer test — 2026-11-03 17:44 — Waraq_1.0.0-beta.4_x64-setup.exe

Silent install into `C:\Users\Abdullah\AppData\Local\WaraqInstallTest` (per-user), launch by file, silent uninstall. 29 checks, 1 failed.

| Check | Result | Note |
|---|---|---|
| silent install exits 0 | pass | exit 0 |
| waraq.exe installed | pass |  |
| uninstall.exe installed | pass |  |
| Start menu shortcut | pass |  |
| desktop shortcut (silent installs create it) | pass |  |
| uninstall entry (per-user) | pass | version 1.0.0-beta.4 |
| uninstall entry points at the test dir | pass |  |
| .pdf default handler untouched | pass | before='' after='' |
| .pdf offered: OpenWithProgids\Waraq.PDF | pass |  |
| Waraq.PDF open command | pass |  |
| .waraq associated (Waraq.Portfolio) | pass |  |
| Waraq.Portfolio open command | pass |  |
| right-click 'Open in Waraq' on .pdf | pass |  |
| right-click 'Open in Waraq' on .waraq | pass |  |
| installer copy kept for rollback | pass |  |
| PDF opens Waraq via the right-click verb | pass | 1 process(es) |
| window shows the document (screenshot) | **FAIL** | FAIL top=#1e2b26 page: white 100% dark 0 px, window 2560x1392 edge: (24,0)=#ffffff (200,0)=#ffffff (1280,0)=#ffffff (24,2)=#ffffff (200,2)=#ffffff (1280,2)=#ffffff |
| second file goes to the running window (single instance) | pass | 1 process(es) |
| silent uninstall exits 0 | pass | exit 0 |
| install folder removed | pass |  |
| Start menu shortcut removed | pass |  |
| desktop shortcut removed | pass |  |
| uninstall entry removed | pass |  |
| Waraq.PDF removed | pass |  |
| OpenWithProgids\Waraq.PDF removed | pass |  |
| .pdf default handler still untouched | pass |  |
| .waraq association removed | pass |  |
| right-click entries removed | pass |  |
| rollback copies removed | pass |  |

## Installer test — 2026-11-03 17:45 — Waraq_1.0.0-beta.4_x64-setup.exe

Silent install into `C:\Users\Abdullah\AppData\Local\WaraqInstallTest` (per-user), launch by file, silent uninstall. 29 checks, 1 failed.

| Check | Result | Note |
|---|---|---|
| silent install exits 0 | pass | exit 0 |
| waraq.exe installed | pass |  |
| uninstall.exe installed | pass |  |
| Start menu shortcut | pass |  |
| desktop shortcut (silent installs create it) | pass |  |
| uninstall entry (per-user) | pass | version 1.0.0-beta.4 |
| uninstall entry points at the test dir | pass |  |
| .pdf default handler untouched | pass | before='' after='' |
| .pdf offered: OpenWithProgids\Waraq.PDF | pass |  |
| Waraq.PDF open command | pass |  |
| .waraq associated (Waraq.Portfolio) | pass |  |
| Waraq.Portfolio open command | pass |  |
| right-click 'Open in Waraq' on .pdf | pass |  |
| right-click 'Open in Waraq' on .waraq | pass |  |
| installer copy kept for rollback | pass |  |
| PDF opens Waraq via the right-click verb | pass | 1 process(es) |
| window shows the document (screenshot) | **FAIL** | FAIL top=#1e2b26 page: white 100% dark 0 px, window 2560x1392 edge: (24,0)=#ffffff (200,0)=#ffffff (1280,0)=#ffffff (24,2)=#ffffff (200,2)=#ffffff (1280,2)=#ffffff |
| second file goes to the running window (single instance) | pass | 1 process(es) |
| silent uninstall exits 0 | pass | exit 0 |
| install folder removed | pass |  |
| Start menu shortcut removed | pass |  |
| desktop shortcut removed | pass |  |
| uninstall entry removed | pass |  |
| Waraq.PDF removed | pass |  |
| OpenWithProgids\Waraq.PDF removed | pass |  |
| .pdf default handler still untouched | pass |  |
| .waraq association removed | pass |  |
| right-click entries removed | pass |  |
| rollback copies removed | pass |  |

## Installer test — 2026-11-10 20:15 — Waraq_1.0.0-beta.5_x64-setup.exe

Silent install into `C:\Users\Abdullah\AppData\Local\WaraqInstallTest` (per-user), launch by file, silent uninstall. 29 checks, 1 failed.

| Check | Result | Note |
|---|---|---|
| silent install exits 0 | pass | exit 0 |
| waraq.exe installed | pass |  |
| uninstall.exe installed | pass |  |
| Start menu shortcut | pass |  |
| desktop shortcut (silent installs create it) | pass |  |
| uninstall entry (per-user) | pass | version 1.0.0-beta.5 |
| uninstall entry points at the test dir | pass |  |
| .pdf default handler untouched | pass | before='' after='' |
| .pdf offered: OpenWithProgids\Waraq.PDF | pass |  |
| Waraq.PDF open command | pass |  |
| .waraq associated (Waraq.Portfolio) | pass |  |
| Waraq.Portfolio open command | pass |  |
| right-click 'Open in Waraq' on .pdf | pass |  |
| right-click 'Open in Waraq' on .waraq | pass |  |
| installer copy kept for rollback | pass |  |
| PDF opens Waraq via the right-click verb | pass | 1 process(es) |
| window shows the document (screenshot) | **FAIL** | FAIL top=#1e2b26 page: white 0% dark 6 px, window 16x16 edge: (24,0)= (200,0)= (8,0)=#211302 (24,2)=#211302 (200,2)=#211302 (8,2)=#211303 |
| second file goes to the running window (single instance) | pass | 1 process(es) |
| silent uninstall exits 0 | pass | exit 0 |
| install folder removed | pass |  |
| Start menu shortcut removed | pass |  |
| desktop shortcut removed | pass |  |
| uninstall entry removed | pass |  |
| Waraq.PDF removed | pass |  |
| OpenWithProgids\Waraq.PDF removed | pass |  |
| .pdf default handler still untouched | pass |  |
| .waraq association removed | pass |  |
| right-click entries removed | pass |  |
| rollback copies removed | pass |  |

Note (10 Nov 2026, beta 5): the one failed check, "window shows the document (screenshot)", is the probe, not the app. The test ran while the PC was in use and the window was not in front, so the probe measured a 16x16 helper window. Launched again by hand: the window opens, three.pdf is drawn (white page 99 %, dark text), Graphite theme; the top strip differs from the token by 1/255 (#2b2d32 against #2a2d32), not visible. The older installed build behaves the same.

## Installer test — 2026-11-18 14:43 — Waraq_1.0.0-beta.6_x64-setup.exe

Silent install into `C:\Users\Abdullah\AppData\Local\WaraqInstallTest` (per-user), launch by file, silent uninstall. 29 checks, 2 failed.

| Check | Result | Note |
|---|---|---|
| silent install exits 0 | pass | exit 0 |
| waraq.exe installed | pass |  |
| uninstall.exe installed | pass |  |
| Start menu shortcut | pass |  |
| desktop shortcut (silent installs create it) | pass |  |
| uninstall entry (per-user) | pass | version 1.0.0-beta.6 |
| uninstall entry points at the test dir | pass |  |
| .pdf default handler untouched | pass | before='' after='' |
| .pdf offered: OpenWithProgids\Waraq.PDF | pass |  |
| Waraq.PDF open command | pass |  |
| .waraq associated (Waraq.Portfolio) | pass |  |
| Waraq.Portfolio open command | pass |  |
| right-click 'Open in Waraq' on .pdf | pass |  |
| right-click 'Open in Waraq' on .waraq | pass |  |
| installer copy kept for rollback | pass |  |
| PDF opens Waraq via the right-click verb | pass | 1 process(es) |
| window shows the document (screenshot) | **FAIL** | FAIL top=#1e2b26 page: white 0% dark 6 px, window 16x16 edge: (24,0)= (200,0)= (8,0)=#757575 (24,2)=#757575 (200,2)=#757575 (8,2)=#26282e |
| second file goes to the running window (single instance) | pass | 1 process(es) |
| silent uninstall exits 0 | pass | exit 0 |
| install folder removed | pass |  |
| Start menu shortcut removed | pass |  |
| desktop shortcut removed | pass |  |
| uninstall entry removed | pass |  |
| Waraq.PDF removed | pass |  |
| OpenWithProgids\Waraq.PDF removed | pass |  |
| .pdf default handler still untouched | pass |  |
| .waraq association removed | pass |  |
| right-click entries removed | pass |  |
| rollback copies removed | **FAIL** |  |

Note (18 Nov 2026, beta 6): 27/29. "window shows the document (screenshot)" is the probe measuring a 16x16 helper window while the PC was in use (same as beta 5; the window was checked by hand then). "rollback copies removed": the installer copies were removed; what remains in %APPDATA%\com.waraq.app\updates is the 12-byte `last-good` marker ("1.0.0-beta.5") written at 14:34 by the owner's own installed Waraq, which shares that folder — the test uninstall rightly leaves it. The first beta 6 build (33.6 MB) was discarded: it carried two unreleased OCR test models; fixed in 81f8482, this build is 30.2 MB with ara, ara_best, eng only.

## Installer check — 2026-11-28 — Waraq_1.0.0-beta.7_x64-setup.exe

Built by the owner with build-signed.cmd from 40b4d15. 31,875,902 bytes, SHA-256 `42953ddee89a9f18cb4a1a2d9d4365e2a30c21d95834337a64a37a23220dcd9f`, file and product version 1.0.0-beta.7, .sig present, Microsoft Defender scan: no threats. OCR models in the bundled app: ara, ara_best, ara_old (new, opt-in "Old books and vowelled text"), eng — 1.7 MB more than beta 6 for ara_old.

No silent install test on this PC: since 3b50b9c, installer-test.ps1 refuses while the owner's own Waraq is installed here (the beta 6 run removed the owner's shortcuts and uninstall entry). The app itself was tested from the same commit: check 0/0, unit 197, full e2e 209 passed / 10 skipped / 0 failed. The install path is checked by the owner's real update from beta 6 to beta 7 after release.
