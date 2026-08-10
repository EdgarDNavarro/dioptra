# SDD Exploration — `icon-generator` (Dioptra)

> Scope: single-image → 8 PNG app-icon sizes (16→1024) + multi-resolution `favicon.ico`, bundled in a ZIP. Client-side only, Canvas API. Follows the image-converter tool pattern.
> Branch at exploration time: `feat/image-converter-foundation` (HEAD `0f630f6`). `openspec/` did not exist yet — this is the first OpenSpec artifact in the repo.

## 1. Current State

### 1.1 Registry entry (`src/registry.tsx` lines 62–72)
- `ICON_GENERATOR` is fully defined: `id: 'icon-generator'`, `slug: 'icon-generator'`, `name: 'Icon Generator'`, description *"Craft app icons at classic sizes. 16x16 through 1024x1024."*, `icon: AppWindow` (already imported from lucide-react), `plan: 'free'`, **`route: ''`** and **placeholder `lazyComponent`**, **`comingSoon: true`**.
- It lives in the `comingSoonTools` array (line 76), **NOT** in the exported `tools` array (line 74). `getTool()` searches only `tools`, so `/tools/icon-generator` currently 404s → router `Navigate` to `/`.

### 1.2 HomePage coming-soon rendering (`src/components/HomePage.tsx`)
- `tools.map(ToolCard)` renders active tools with a `<Link>`; `getComingSoonTools().map(ComingSoonCard)` renders locked cards (`tool-card--locked`, `Lock` icon, `cursor: default`).
- HomePage is **fully data-driven from the registry** — moving `ICON_GENERATOR` into `tools` automatically moves its card to the active grid and removes the lock. No HomePage code change required.
- The "Coming soon" section stays (PDF Compressor + Image Resizer remain).

### 1.3 image-converter end-to-end (the reference pattern)
- `src/registry.tsx` → `src/router.tsx`: generic `ToolRoute` resolves `getTool(toolId)` → `lazy(tool.lazyComponent)` (cached) → `<ProRoute>` → `<ToolShell tool metadataWarning>` → lazy page. Legacy alias: `{ path: 'image-converter', element: <Navigate to="/tools/image-converter" replace /> }`.
- Tool folder `src/tools/image-converter/`:
  - `index.tsx` — `ConverterPage({ adapter = new BrowserCanvasAdapter() })` (adapter injection for tests) + `default` export; heavy inline styles using CSS vars.
  - `useConverter.ts` — batch state machine (add → sequential queue → done/error; alpha→opaque pause/resume; abort keeps completed files).
  - `core/pure.ts` — `Format`/`OutputFormat`, `detectFormat`, `generateFilename`, `buildEncodeOptions`, `formatSupportsAlpha`, `isSupportedInput/Output` (unit-tested).
  - `core/limits.ts` — `MAX_FILE_SIZE` 50 MB, `MAX_DIMENSION` 16384, `WARN_DIMENSION` 8192, batch caps (10 files / 200 MB), `LimitError`.
  - `core/canvas.ts` — `CanvasAdapter` interface (`decode`, `encode`) + `BrowserCanvasAdapter` (`createImageBitmap` → canvas; `toBlob`), `hasAlphaFromCanvas` banded scan.
  - `core/pipeline.ts` — orchestration: detect → limits → HEIC → decode → alpha check → encode; every failure is an error RESULT, never a rejection.
  - `core/zip.ts` — `createZip(files: {name, blob}[])` via JSZip (generic).
  - `core/capabilities.ts` — AVIF probe. `core/heic.ts` — `convertHeic` via heic2any.
- Tests: `registry.test.ts`, `router.test.tsx`, `HomePage.test.tsx`, `index.test.tsx`, `useConverter.test.ts`, `core/*.test.ts`. jsdom has no canvas → tests inject a fake adapter; the binary/PNG paths are unit-tested pure.
- Design language: warm gradient pixel-art. CSS custom properties in `src/styles/themes.css` (`--color-primary: #a855f7`, `--bg-body: #120f17`, spacing/radius/transition tokens); `src/index.css` has `.tool-card`, `.drop-zone`, `.file-card`, `.converter-progress`, `.dialog`, `.badge` classes; converter page mixes classes with inline `var(--…)` styles.

### 1.4 Notable detail
- `core/pure.ts` already recognizes `ico` as an INPUT format (`image/x-icon`, `image/vnd.microsoft.icon`) — but ICO is **not** a supported output anywhere; Canvas cannot encode ICO natively.

## 2. Reusable Assets

### 2.1 Reuse as-is (zero changes)
| Asset | Why it fits |
|---|---|
| `core/zip.ts` `createZip` | Fully generic (name + blob list) — ZIP bundle for icons + favicon. |
| `core/limits.ts` | `MAX_FILE_SIZE` (50 MB), `MAX_DIMENSION` (16384), `checkDimensions` — identical constraints apply; batch functions simply unused (single file). |
| `DownloadButton` | Generic blob+filename download (object-URL anchor) — per-size PNG and favicon downloads. |
| UI primitives | `Button`, `Card`, `Badge`, `Spinner`, `Dialog`, `Tooltip` — grid of sizes + states + potential dialogs. |
| Fancy components | `TargetCursor` (cursor replacement, used by converter page); `DepthCarousel`/`ElasticSlider` exist but are NOT a fit (see 3.4). |
| `registry.tsx` icon | `AppWindow` already imported. |
| `BrowserCanvasAdapter.decode` | Universal decode of png/jpeg/webp/gif/bmp/avif/svg/heic inputs to a `CanvasSource`. |

### 2.2 Adapt
- `DropZone` — currently `multiple` + batch (`accept="image/*"`, skipped-file counter). Icon generator takes **one** file. Add a `multiple?: boolean` prop (default `true`, `false` sets `multiple={false}` on the input and drops extras) — small, backward-compatible change; or a local single-file drop zone. Reuse pattern preferred.
- `FileList` — batch-oriented; a single-file card can reuse it (one entry) or render a slim custom card. Low-stakes choice.
- `core/pure.ts` `generateFilename` — similar naming logic needed for `icon-{size}.png` (new local helper rather than coupling).

### 2.3 NOT reusable (different semantics)
- `ConversionOptions` / `Select` / `Slider` / `ElasticSlider` — no format choice (always PNG), no quality slider (lossless, max quality).
- `BackgroundColorDialog` / `PRESET_BACKGROUNDS` / `pipeline.ts` alpha→background flow — PNG preserves alpha; no flattening prompt needed.
- `MetadataWarning` — outputs are freshly generated artwork; input metadata is irrelevant. (EXIF orientation IS respected automatically: `createImageBitmap` applies orientation by default.)
- `useConverter` batch queue — single file needs a simpler hook (no queue, no abort-of-batch, no pending-background state).

## 3. New Work Needed

### 3.1 What's different vs image-converter
| Dimension | image-converter | icon-generator |
|---|---|---|
| Input | Batch (≤10 files) | **One** file |
| Outputs | 1 format × N files, chosen by user | **8 fixed sizes** (16, 32, 48, 64, 128, 256, 512, 1024) + `favicon.ico` (16/32/48) |
| Format selection | PNG/JPEG/WebP/AVIF | None — always PNG (+ICO container) |
| Quality slider | Lossy formats | None — lossless PNG |
| Alpha handling | Flatten prompt for opaque formats | Alpha preserved (PNG) |
| Preview UX | DepthCarousel (variable count) | **Grid of all sizes** (fixed 8 + favicon) |
| Geometry | Aspect preserved | **Center-crop to square** (app-icon standard) |
| New capability | — | **ICO container generation** (Canvas can't do it) |

### 3.2 ICO format research — how to build `.ico` client-side
ICO (MS-ICON) is a simple container the Canvas API knows nothing about. Structure:
- **ICONDIR header (6 bytes)**: `u16 reserved = 0`, `u16 type = 1`, `u16 count = N`.
- **N × ICONDIRENTRY (16 bytes each)**: `u8 width` (0 → 256), `u8 height` (0 → 256), `u8 colorCount = 0`, `u8 reserved = 0`, `u16 planes = 1`, `u16 bitCount = 32`, `u32 bytesInRes`, `u32 imageOffset`.
- **Per-entry payload**, one of two encodings:
  - **(A) PNG-embedded** (Vista+): the entry payload IS a complete PNG file. Canvas gives us exactly that via `toBlob('image/png')`. Trivial to assemble; supported by all modern browsers for favicons and by Windows 10/11.
  - **(B) BMP/DIB**: 40-byte BITMAPINFOHEADER (biHeight = height×2 to include the AND mask) + bottom-up BGRA rows + 1bpp AND mask. ~120 lines, only needed for legacy Windows XP shell rendering of PNG entries (historically 16×16 PNG entries could render blank on old Windows).

**Recommended: (A) PNG-embedded.** Favicon.ico is consumed by browsers, which handle PNG entries fine. Implementation = one pure function, ~60–90 lines with DataView, fully unit-testable (assert magic `00 00 01 00`, count, each `imageOffset`, and the `89 50 4E 47` PNG signature at every offset).

**Library landscape:**
| Option | Pros | Cons | Verdict |
|---|---|---|---|
| Hand-rolled pure builder on canvas PNG blobs | Zero deps; fits the existing pure-core + adapter-injection test pattern; bytes fully unit-testable | None meaningful | **Recommended** |
| `png-to-ico` (npm) | Ready-made encoder | Adds a dep; re-decodes PNGs we already have as bytes; browser build needs verification; library unverified in this session (not in Context7 index) | Fallback only |
| `to-ico` (npm) | Popular | Node/Buffer-oriented — not browser-friendly without polyfills | No |
| BMP/DIB manual encoding | Max legacy compat | More code, more risk for zero favicon benefit | Defer (only if a legacy-Windows requirement appears) |

### 3.3 Favicon sizes
- **16×16, 32×32, 48×48** (per user request) — the classic favicon.ico triple. Optional 64×64 can be added trivially (same builder). Note: if a 256 entry is ever added, width/height bytes are `0`, not `256` (spec quirk).
- The app-icon PNG set (16…1024) is generated from the same decoded source — the 16/32/48 canvases are reused as favicon.ico payloads (no double work).

### 3.4 New components/core
- **`core/ico.ts`** — `buildIco(entries: { size: number; png: Uint8Array }[]): Uint8Array` + `icoBlob()` helper (MIME `image/x-icon`). Pure.
- **`core/pure.ts`** (icon flavor) — `APP_ICON_SIZES = [16,32,48,64,128,256,512,1024]`, `FAVICON_SIZES = [16,32,48]`, `computeCropRect(w, h)` center-crop geometry (pure), output naming (`icon-16.png`, …, `favicon.ico`).
- **`core/canvas.ts`** — `IconCanvasAdapter`: compose `BrowserCanvasAdapter.decode` + new `resizeTo(source, size)` (square-crop draw with `imageSmoothingEnabled = true`, `imageSmoothingQuality = 'high'`) + `toPng(canvas)`. Keep image-converter's `canvas.ts` untouched (zero risk to the verified change). Optional quality enhancement: iterative half-step downscale for extreme ratios (16384 → 16) to reduce aliasing — nice-to-have, not v1-blocking.
- **`useIconGenerator.ts`** — single-file state machine: `idle → decoding → generating → done/error`; produces 8 PNG blobs + favicon.ico blob + ZIP blob; cleanup of preview object URLs.
- **`components/SizeGrid.tsx`** — grid preview of all sizes at real pixel ratios + favicon.ico card with per-item `DownloadButton`; replaces the DepthCarousel UX. Also a small **input-dimension + "center-cropped to square" note** and an **upscale warning** when input < 1024 px.
- **`index.tsx`** — `IconGeneratorPage({ adapter })` + default export, mirroring converter wiring; inline styles with the same CSS vars; `TargetCursor` for consistency.

## 4. Architecture Alignment

### 4.1 Folder structure (mirrors image-converter exactly)
```
src/tools/icon-generator/
  index.tsx              # IconGeneratorPage ({ adapter }) + default export
  useIconGenerator.ts    # single-file hook
  components/
    SizeGrid.tsx         # fixed-size preview grid + favicon card
  core/
    ico.ts               # buildIco pure binary builder   [NEW — the novel capability]
    canvas.ts            # IconCanvasAdapter (decode via BrowserCanvasAdapter + resizeTo + toPng) [NEW]
    pure.ts              # ICON_SIZES, computeCropRect, naming [NEW]
    limits.ts            # import from ../image-converter/core/limits (no duplication)
    zip.ts               # import createZip from ../image-converter/core/zip (no duplication)
```
- Cross-tool imports are already established practice in this repo (registry.tsx imports `MetadataWarning` from image-converter). Per the prior exploration's YAGNI rule, extract to a shared `src/lib/` only when a THIRD tool needs it — not now.

### 4.2 `src/registry.tsx`
- `ICON_GENERATOR`: set `route: '/tools/icon-generator'`, `lazyComponent: () => import('./tools/icon-generator')`, remove `comingSoon: true`. No `metadataWarning`.
- Move `ICON_GENERATOR` from `comingSoonTools` into `tools` (after `IMAGE_CONVERTER`).
- No new imports needed (`AppWindow` already imported).

### 4.3 `src/router.tsx`
- Add legacy alias next to the image-converter one:
  `{ path: 'icon-generator', element: <Navigate to="/tools/icon-generator" replace /> }`
- No other router changes (generic `/tools/:toolId` route already handles it).

### 4.4 `src/components/HomePage.tsx`
- **No code change required** — data-driven. Optional polish (out of scope): `HOW_IT_WORKS_STEPS` copy is converter-specific ("Batch processing, HEIC support…"); genericize once more than one tool is live.

### 4.5 Tests to add / update
- **Update** `registry.test.ts`: `tools` length 1 → 2; assert icon-generator entry (route prefix, lazyComponent resolves to renderable, id uniqueness).
- **Update** `router.test.tsx`: add `/icon-generator` → `/tools/icon-generator` redirect test (mirrors existing alias test).
- `HomePage.test.tsx` survives unchanged (coming-soon assertions iterate `getComingSoonTools()`).
- **Add**: `core/ico.test.ts` (header bytes, count, offsets, PNG signatures), `core/pure.test.ts` (sizes, crop rect, naming), `core/canvas.test.ts` (resize math via fake source), `useIconGenerator.test.ts`, `index.test.tsx` (fake adapter injection — same pattern as converter), `SizeGrid.test.tsx`.

## 5. Dependencies

- **No new npm packages required.** Canvas `toBlob('image/png')` is universal; ICO builder is hand-rolled bytes; JSZip (already installed `^3.10.1`) handles the ZIP via existing `createZip`.
- `png-to-ico` is the only credible library alternative and is explicitly **not** recommended (redundant PNG decode + unverified browser build + new dep for ~90 lines of pure code).
- Bundle impact: the tool is lazy-loaded via existing `lazyComponent` — zero main-bundle impact.

## 6. Risk Assessment

### Technical
- **ICO format complexity — LOW/MEDIUM.** Spec is small and stable; PNG-embedded entries are well supported by browsers and Windows 10/11. Residual risk: 16×16 PNG entries on legacy Windows shell (mitigation: BMP encoding deferred until a real requirement appears — favicon.ico here is browser-consumed). All bytes unit-testable.
- **Browser compatibility — LOW.** `toBlob('image/png')` universal; `createImageBitmap` already in use; `imageSmoothingQuality: 'high'` ignored (not broken) pre-Safari 17.
- **Downscale quality — LOW.** One-shot drawImage from huge sources to 16 px can alias; iterative halving is a documented enhancement, not a blocker.

### UX
- **Confusion with Image Resizer (coming-soon)** — both are resize tools. Mitigate with distinct registry description already present ("classic sizes … 16x16 through 1024x1024") + tool page copy emphasizing app icons + favicon.ico + ZIP.
- **Non-square input** — must communicate center-crop-to-square (industry standard; users expect it, but say it in the UI).
- **Upscaling** — inputs < 1024 px produce interpolated 512/1024 outputs; show input dimensions + a soft note.
- **File-size limits at 1024 px** — 50 MB / 16384 px caps reused from converter; 8 canvases from one decode is cheap; sequential generation + object-URL cleanup keeps memory bounded.

### Delivery
- **Estimate: ~1,200–1,600 changed lines including tests** (ico.ts + pure + canvas + hook + SizeGrid + index + wiring + 6 test files) — well over the 400-line review budget → **chained PRs recommended**.
  - Suggested slices: **PR 1** — `core/ico.ts` + `core/pure.ts` + tests (pure bytes, zero UI); **PR 2** — canvas adapter + `useIconGenerator` + `SizeGrid` + `index.tsx` + tests (tool works in isolation); **PR 3** — registry/router wiring + HomePage + registry/router test updates.
- Branch: change must start from the image-converter baseline (`feat/image-converter-foundation` or post-merge main).
- No `openspec/` existed before this artifact — confirm sdd-init baseline (config.yaml / specs) before/at proposal.

## 7. Recommendation

Build the tool as a **third tool entry reusing the image-converter seams**: new `src/tools/icon-generator/` folder with a pure `ico.ts` binary builder (PNG-embedded entries, zero deps), an `IconCanvasAdapter` composing the existing `BrowserCanvasAdapter.decode` with a new `resizeTo`/`toPng`, a single-file `useIconGenerator` hook, a `SizeGrid` preview (not a carousel), and registry/router wiring that flips the existing `comingSoon` entry to active. Reuse `createZip`, `limits`, `DownloadButton`, `DropZone` (single-file mode), and the UI primitives; no new npm packages; chained PRs per the 400-line budget.

## 8. Ready for Proposal

**Yes.** Scope is crisp: single image → 8 PNGs + favicon.ico + ZIP; the only genuinely new capability is the ICO builder, which is small, pure, and fully testable. All reuse paths and wiring points are identified above. Next phase: sdd-propose (intent/scope/approach, including the chained-PR slice plan).
