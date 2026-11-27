# Third-party fonts

| Font | Use | Licence | Files |
|---|---|---|---|
| Tajawal | app interface (Arabic/Latin), generated pages | SIL OFL 1.1 | `public/fonts/Tajawal-*.ttf`, `Tajawal-OFL.txt` |
| Noto Naskh Arabic, Noto Sans Arabic | own-font text editing, OCR test images | SIL OFL 1.1 | `public/fonts/Noto*.ttf`, `Noto-Arabic-OFL.txt` |
| Amiri (Regular, Bold) | Arabic in converted Office documents (desktop app, copied next to LibreOffice at conversion time) | SIL OFL 1.1 | `src-tauri/fonts/Amiri-*.ttf`, `Amiri-OFL.txt` |

The OFL licence texts sit beside the font files. The Office/CAD add-on pack (LibreOffice, LibreDWG) has its own notices in its `THIRD-PARTY-ENGINES.txt`.

# OCR engine and data

| Part | Use | Licence | Files |
|---|---|---|---|
| Tesseract.js 6.0.1, tesseract.js-core | OCR engine (WebAssembly) | Apache-2.0 | `public/ocr/*.js`, `*.wasm`, `LICENSE-tesseract.txt`, `LICENSE-core.txt` |
| Tesseract trained data (`ara`, `eng`) | OCR languages | Apache-2.0 | `public/ocr/*.traineddata.gz`, `LICENSE-data.txt` |
| `ara_old` (old books and vowelled text) | OCR panel opt-in Arabic model | Apache-2.0 | `public/ocr/ara_old.traineddata.gz`, `NOTICE-ara_old.txt` |

`ara_old` was trained by the Waraq project from tessdata_best `ara` (Apache-2.0) with public-domain Wikimedia Commons scans and
lines rendered in system fonts (`tools/ocr-gpu/README.md`). The `public/ocr` files are fetched by `node tools/get-ocr.mjs`.
