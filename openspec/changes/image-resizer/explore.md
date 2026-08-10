# SDD Exploration — `image-resizer` (Dioptra)

> Scope: activate the IMAGE_RESIZER coming-soon tool. Batch images → exact W×H dimensions via 5 resize modes (Fit / Cover / Stretch / Width-only / Height-only) → PNG/JPEG via Canvas API → ZIP download. Heavy focus on aesthetics and micro-interactions. Client-side only; zero new npm packages.
> Reference pattern: `image-converter` (batch state machine, core seams, components) and `icon-generator` (what NOT to duplicate — single-file flow, geometry logic like `cropToSquare`).

## 1. Current State

### 1.1 Registry entry (`src/registry.tsx` lines 50–60)
- `IMAGE_RESIZER` is fully defined: `id: 'image-resizer'`, `slug: 'image-resizer'`, `name: 'Image Resizer'`, description *"Rescale to exact dimensions. Batch processing keeps your flow warm."*, `icon: Crop` (already imported from lucide-react), `plan: 'free'`, **`route: ''`**, placeholder `lazyComponent`, **`comingSoon: true`**.
- Lives in `comingSoonTools` (line 76), NOT in the exported `tools` array (line 74). `getTool()` searches only `tools`, so `/tools/image-resizer` 404s → router `Navigate` to `/`.
- Contrast with `IMAGE_CONVERTER`/`ICON_GENERATOR` (both fully wired: `route`, real `lazyComponent`, `metadataWarning: MetadataWarning`).

### 1.2 Activation surface
- **`src/router.tsx`** — generic `ToolRoute` already handles any tool in `tools`: `getTool(toolId)` → cached `lazy()` → `<ProRoute>` → `<ToolShell tool metadataWarning>` → page. Adding a legacy alias `{ path: 'image-resizer', element: <Navigate to="/tools/image-resizer" replace /> }` next to the existing `image-converter`/`icon-generator` aliases is the only router change.
- **`src/components/HomePage.tsx`** — fully data-driven from the registry: `tools.map(ToolCard)` renders active tools, `getComingSoonTools().map(ComingSoonCard)` renders locked cards. Moving `IMAGE_RESIZER` into `tools` auto-moves its card to the active grid; the "Coming soon" section keeps PDF Compressor. **No HomePage code change.**
- **`src/registry.test.ts`** — asserts `tools` has length 2 and ids `[image-converter, icon-generator]`; must be updated (2 → 3). `HomePage.test.tsx` iterates `getComingSoonTools()` → survives unchanged.

### 1.3 image-converter — the reference seam (what the resizer inherits)
- `src/tools/image-converter/`:
  - `index.tsx` — `ConverterPage({ adapter = new BrowserCanvasAdapter() })` (adapter injection for jsdom tests) + default export; inline styles via CSS vars; `TargetCursor`, `ElasticSlider`, `DepthCarousel`; batch: DropZone → options card → progress → action row (Convert / Abort / Clear / ZIP Download) → FileList → results.
  - `useConverter.ts` — batch state machine: add → sequential for-await queue → per-file status (`pending → decoding → encoding → needs-background → done/error`); abort keeps completed files; config changes call `resetForChange()` (done/error → pending); refs mirror state for the async queue; `makeId()` + `URL.createObjectURL` previews revoked on remove/clear/unmount.
  - `core/pure.ts` — `Format`/`OutputFormat`, `detectFormat` (MIME map), `generateFilename`, `buildEncodeOptions`, `formatSupportsAlpha`, `isSupportedInput` (everything except `unknown`).
  - `core/limits.ts` — `MAX_FILE_SIZE` 50 MB, `MAX_DIMENSION` 16384, `WARN_DIMENSION` 8192, batch caps 10 files / 200 MB, `LimitError`, `assertLimits`, `checkDimensions`, `assertBatchLimits`.
  - `core/canvas.ts` — `CanvasAdapter` (`decode` → `CanvasSource{canvas,width,height,hasAlpha}`, `encode` → `toBlob`), `BrowserCanvasAdapter` (`createImageBitmap` decode, banded `hasAlphaFromCanvas` alpha scan, optional background flatten).
  - `core/pipeline.ts` — `createPipeline(adapter)` per-file: detect → limits → HEIC pre-decode → alpha check → background decision → encode; **every failure is an error RESULT, never a rejection** (corrupt file cannot crash a batch). `needsBackground()` only for alpha → opaque formats.
  - `core/zip.ts` — `createZip(files: {name, blob}[])` via JSZip (fully generic).
  - `core/heic.ts` — `convertHeic(file)` → PNG blob via heic2any. `core/capabilities.ts` — AVIF probe (not needed by resizer).
  - `components/` — `DropZone` (batch, `multiple?: boolean`, `accept="image/*"`, skipped-file counter, `.cursor-target`), `FileList` (`.file-card` rows with thumb/name/size·format/Badge status/remove), `DownloadButton`, `MetadataWarning` (EXIF/ICC stripped, rendered in ToolShell header), `OutputPreview`, `ConversionOptions` (Select+Slider), `BackgroundColorDialog`.
- **CSS** — `src/styles/themes.css`: tokens (`--color-primary: #a855f7`, `--bg-body: #120f17`, `--bg-elevated: #1b1722`, `--bg-hover: #373044`, `--border-subtle: #2f293a`, `--radius-sm/md/lg/xl/full`, `--sp-1..12`, `--transition-fast/base/slow`, `--shadow-glow`, `--color-danger/success/gold`, Inter). `src/index.css`: `.drop-zone`, `.file-card*`, `.converter-progress*`, `.dialog*`, `.badge*`, `.btn*` (no `:active` press feedback today), `.select*`, `.slider*`, plus a **global `@media (prefers-reduced-motion: reduce)` kill-switch** (line 459) that new motion automatically honors.
- **Fancy shared components** — `TargetCursor` (gsap cursor replacement; every tool page uses it), `ElasticSlider` (motion/react springs; rubberband overflow + bounce on release — used for converter quality), `DepthCarousel` (3D results carousel).

### 1.4 icon-generator — what NOT to duplicate
- `useIconGenerator.ts` is a **single-file** state machine (`idle → processing → done/error`) — no queue, no batch. The resizer is batch, so the converter's queue hook is the right skeleton.
- `core/canvas.ts` shows the center-crop pattern (`cropToSquare` → `sx = (w - side)/2`) — the resizer's **Cover** mode is the same idea generalized to arbitrary W×H.
- `core/pure.ts` `ICON_SIZES` fixed sizes vs. the resizer's **user-entered dimensions** — different config model.

## 2. Reusable Assets

### 2.1 Reuse as-is (zero changes)
| Asset | Why it fits |
|---|---|
| `image-converter/core/zip.ts` `createZip` | Fully generic (name+blob list). Already imported cross-tool by icon-generator. |
| `image-converter/core/limits.ts` | Identical constraints: 50 MB/file, 16384 px, batch 10 files / 200 MB. Same code path, same errors. |
| `image-converter/core/pure.ts` — `detectFormat`, `isSupportedInput`, `buildEncodeOptions`, `generateFilename`, `formatSupportsAlpha` | PNG/JPEG output only, but these functions are format-agnostic; `buildEncodeOptions('png'|'jpeg', quality)` covers both output formats with no background handling. |
| `image-converter/core/canvas.ts` `BrowserCanvasAdapter.decode` | Universal decode (png/jpeg/webp/avif/heic/gif/bmp/ico/svg) → `CanvasSource`. `encode` reused as-is for PNG/JPEG `toBlob`. |
| `image-converter/core/heic.ts` `convertHeic` | heic2any already installed + used by both other tools; one import keeps HEIC inputs working with zero new deps. |
| `DropZone` (`multiple` defaults true) | Exactly the batch upload UX requested ("like image-converter"). |
| `FileList` (statuses: pending/decoding/encoding/done/error) | Resizer's per-file stages are a subset (no `needs-background`). Only `STATUS_LABELS` needs a resizer-specific map (see 2.2) — or a `statusLabels` prop. |
| `DownloadButton` | Generic blob+filename download; per-file + ZIP. |
| `MetadataWarning` | Canvas resize strips EXIF/ICC exactly like conversion — same warning, same ToolShell slot. |
| UI primitives | `Button`, `Card`, `Badge`, `Spinner`, `Dialog` (mode-info popup), `Tooltip` (if needed). |
| Fancy components | `TargetCursor` (tool-page consistency), `ElasticSlider` (JPEG quality), optional `DepthCarousel` (results). |
| CSS | `.drop-zone`, `.file-card*`, `.converter-progress*`, `.dialog*`, `.badge*`; format-pill styling pattern from `index.tsx` (radius-full, selected = primary border + `rgba(168,85,247,0.15)`). |

### 2.2 Adapt (small, backward-compatible)
- `FileList` — add optional `statusLabels?: Record<FileState['status'], string>` (resizer maps `resizing` label and drops `needs-background`); or local copy. Prefer the prop (zero risk to converter).
- `BrowserCanvasAdapter.decode/encode` — composed, not modified, inside a new resizer adapter (see 4.1). image-converter's `canvas.ts` stays untouched (zero risk to the verified change).
- `generateFilename` — same base-name logic; resizer output is `${base}.${format}` (no size suffix — all outputs share target dimensions). Reuse the converter function directly.

### 2.3 NOT reusable
- `useConverter` — the alpha→background pause, format refs, and `needs-background` state are all dead weight for the resizer. Write `useResizer` as a trimmed clone (queue + abort + `resetForChange` stay).
- `core/pipeline.ts` — the background decision (`needsBackground`) doesn't apply (PNG preserves alpha; JPEG has no alpha prompt per scope). A simpler per-file pipeline goes in the resizer.
- `ConversionOptions` — format **Select** + basic **Slider** replaced by: mode selector, dimension inputs, PNG/JPEG pills, ElasticSlider quality.
- `BackgroundColorDialog` / `PRESET_BACKGROUNDS` — no alpha flattening prompt in scope.
- `core/capabilities.ts` (AVIF probe) — no AVIF output.
- `DepthCarousel` (results) — "actual size" preview argues for a plain grid; carousel would distort/hinder measurement (see 5, rejected candidate).

## 3. What's New

### 3.1 Resize modes — Canvas API support
All five modes reduce to one `ctx.drawImage(src, sx, sy, sw, sh, dx, dy, dw, dh)` call. The **pure geometry** belongs in `core/pure.ts`:

| Mode | Math (src w×h → target W×H) | Output canvas | Canvas approach |
|---|---|---|---|
| **Fit** | `s = min(W/w, H/h)`; `dw = w·s`, `dh = h·s` | W×H | Letterbox: `dx=(W−dw)/2`, `dy=(H−dh)/2`; background transparent (PNG) or black (JPEG — see risks) |
| **Cover** | `s = max(W/w, H/h)`; crop overflow | W×H | Center-crop like icon-generator's `cropToSquare` but to arbitrary dims: `sx=(w·s−W)/(2s)`, `sw=W/s` (same for y) |
| **Stretch** | — | W×H | Trivial: `drawImage(src, 0, 0, W, H)`; aspect distortion expected |
| **Width-only** | `dh = round(h·W/w)` | W × dh | Exact width, proportional height; height input ignored/derived |
| **Height-only** | `dw = round(w·H/h)` | dw × H | Exact height, proportional width; width input ignored/derived |

- `computeResize(srcW, srcH, targetW, targetH, mode) → { canvasW, canvasH, sx, sy, sw, sh, dx, dy, dw, dh }` — pure, fully unit-testable (this is the icon-generator `computeCropRect` generalization).
- Width-only / Height-only: the *entered* non-governing dimension is ignored — the UI should visually disable/derive it (show the computed value), not silently drop it.
- **Validation** (`validateDimensions(w, h)`): positive integers ≥ 1, ≤ `MAX_DIMENSION` (16384); round floats; clear error below the inputs ("Width must be a number from 1 to 16384"). Async validation on blur/change; block Resize until valid.
- **Upscale warning**: if either target side > source side, outputs interpolate upward (icon-generator's `upscaled` pattern). Soft note, not a block.

### 3.2 Mode selector UX
- 5 pill buttons (converter format-pill styling: radius-full, primary border + 15% purple bg when active, `transition: all var(--transition-fast)`), labeled **Fit / Cover / Stretch / Width / Height**.
- **Info affordance**: a lucide `Info` icon button beside the "Resize mode" label → opens the existing `Dialog` with all five modes explained (name + one-line plain-language explainer each, e.g. *Cover — fills the frame and crops the edges, like a photo cover photo*). Per find-animation-opportunities, modals stay centered — no trigger anchoring; a spring scale entrance on the dialog (additive CSS in `index.css`, auto-gated by the global reduced-motion rule).
- Switching mode resets done outputs (same `resetForChange` path as converter format switch).

### 3.3 Dimension inputs
- Two number inputs **W × H** (label-above-input per design-taste; `type="number"`, min 1, max 16384) with a `×` separator; error text **below** inputs; labels are real labels, never placeholder-as-label.
- **Presets** (optional row of chips, per brief): 1920×1080, 1280×720, 800×600, 400×300, 512×512, 256×256. Tap fills both inputs; `:active scale(0.97)` feedback. `PRESET_DIMENSIONS` is a pure constant in `core/pure.ts`.
- Locked/derived display: in Width-only the height field shows the computed value (read-only); vice-versa for Height-only.

### 3.4 Format selector + quality
- **PNG / JPEG** pills (same styling as mode pills; simpler than converter's 4 formats). No capability gate needed — both encoders are universal.
- **Quality slider — JPEG only**: reuse `ElasticSlider` exactly as converter does (hidden/absent for PNG; "PNG is lossless — quality is ignored" note like `ConversionOptions`). Quality change also triggers `resetForChange`.

### 3.5 Output & preview
- Filenames: `${base}.png|jpg` (converter `generateFilename`). **Batch ZIP** via `createZip` + `DownloadButton` ("Download All (ZIP)"), per-file `DownloadButton`s.
- **Preview shows resized result at actual size** — a results grid (each card: image at 1:1 pixels, file name, `W × H` meta, per-file download) rather than the DepthCarousel. Reuse the converter's object-URL management pattern (Map + revoke on unmount).

## 4. Architecture Alignment

### 4.1 Folder structure (mirrors image-converter; follows the repo's cross-tool import precedent)
```
src/tools/image-resizer/
  index.tsx                 # ResizerPage ({ adapter }) + default export; TargetCursor; inline CSS-var styles
  useResizer.ts             # batch hook (trimmed useConverter)
  components/
    ModeSelector.tsx        # 5 mode pills + Info button + mode-info Dialog (all five explained)
    DimensionInputs.tsx     # W×H inputs + validation + preset chips
    FormatSelector.tsx      # PNG/JPEG pills (small — could fold into index.tsx like converter's pills)
    ResultGrid.tsx          # actual-size preview grid + per-file download (replaces DepthCarousel)
  core/
    pure.ts                 # ResizeMode, computeResize, validateDimensions, PRESET_DIMENSIONS [NEW]
    canvas.ts               # ResizeCanvasAdapter: compose BrowserCanvasAdapter.decode/encode + resize() [NEW]
    limits.ts               # import from ../image-converter/core/limits (no duplication)
    zip.ts                  # import createZip from ../image-converter/core/zip (no duplication)
    heic.ts                 # import convertHeic from ../image-converter/core/heic (keep HEIC inputs working)
    pipeline.ts             # slim: detect → limits → (HEIC) → decode → computeResize → resize → encode; error-RESULT pattern
```
- `ResizeCanvasAdapter` interface (`decode`, `resize(source, geometry)`, `encode`) mirrors the icon-generator pattern of a tool-specific adapter composing the shared `BrowserCanvasAdapter`; jsdom tests inject a fake. `resize()` draws with `imageSmoothingEnabled = true`, `imageSmoothingQuality = 'high'`, returns a fresh `CanvasSource` sized `canvasW × canvasH`.

### 4.2 Batch state machine — `useResizer` (simpler than `useConverter`)
- Same skeleton: `makeId`, object-URL previews, refs mirroring state, sequential for-await queue, `abort()` keeps completed files, `resetForChange()` on any config change (mode, W, H, format, quality), `assertLimits`/`assertBatchLimits` on add.
- **Removed vs converter**: `pendingBackground`/`backgroundIdRef`/`bgColorRef`/`resolveBackground` (no alpha prompt), format-ref → a single `configRef` (`{ width, height, mode, format, quality }`), stages `pending → decoding → resizing → done/error` (no `needs-background`).
- Config invalid while files exist → Resize disabled with inline validation error; switching mode/format/quality while `converting` is blocked (same guard as converter).

### 4.3 Registry / router wiring (activation)
- `IMAGE_RESIZER`: `route: '/tools/image-resizer'`, `lazyComponent: () => import('./tools/image-resizer')`, add `metadataWarning: MetadataWarning` (Canvas resize strips EXIF/ICC — same truth as converter), remove `comingSoon: true`.
- Move `IMAGE_RESIZER` from `comingSoonTools` into `tools`. No new imports (`Crop` already imported).
- `src/router.tsx`: add legacy alias `{ path: 'image-resizer', element: <Navigate to="/tools/image-resizer" replace /> }`.
- Tests: update `registry.test.ts` (tools 2 → 3, image-resizer entry: route prefix, plan free, lazyComponent resolves, id uniqueness); add router alias test in `router.test.tsx`; `HomePage.test.tsx` survives unchanged.

## 5. Animation Opportunities (gate-checked via find-animation-opportunities)

Design tokens available: `--transition-fast 150ms ease / base 250ms / slow 400ms`; motion/react (v13) + gsap installed; **global reduced-motion kill-switch already in `index.css:459`**. House style per apple-design: critically damped springs (`bounce: 0`) by default; bounce only for momentum interactions (ElasticSlider release already does this).

| # | Moment | Today | Purpose | Frequency | Suggested motion |
|---|---|---|---|---|---|
| 1 | Active mode pill | Swaps instantly | State indication | Occasional | `motion` `layoutId="mode-pill"` spring: `{ type: 'spring', bounce: 0, duration: 0.35 }`; move scale on press `0.97`/160ms |
| 2 | File cards entering | Pop in instantly | Preventing jarring change | Occasional | Staggered enter: `opacity 0→1`, `y 8→0`, 250ms ease-out, `delay: i*40ms` (CSS transitions, not keyframes, so rapid adds retarget) |
| 3 | Mode-info Dialog | Appears instantly | Preventing jarring change | Occasional | Additive CSS entrance: `scale(0.96)→1` + fade, 200ms ease-out (centered — modals exempt from trigger anchoring) |
| 4 | Done-state result cards | Pop in | State indication / delight | Rare (completion) | `scale(0.96)→1` + fade, 200ms ease-out, tiny 30ms stagger |
| 5 | Preset chips / interactive elements | No press feedback | Feedback | Tens/day | `:active { transform: scale(0.97); transition: transform 160ms ease-out }` — near-imperceptible tier; **also add `.btn:active` to shared `index.css`** (one-line, benefits all tools) |
| 6 | Quality slider | — | Already physical | — | ElasticSlider already ships spring release (`bounce: 0.5`) + rubberband — zero new work |

Rejected candidates:
- **DepthCarousel for results** — rejected: the preview's job is measuring actual pixel dimensions; animated 3D layout hinders reading functional output.
- **Animated progress bar fill** — rejected: `converter-progress__bar` already has `width 150ms ease`; tens-of-times frequency tier wants near-imperceptible, which it has.
- **TargetCursor on mode pills** — already exists app-wide via `.cursor-target`; no new work.
- **Ambient/home background animation on the tool page** — rejected: tool pages are functional surfaces; hero effects belong to HomePage only.

## 6. Design Language (frontend-design + apple-design, applied to the existing system)

- **Ground in the subject**: the subject is Dioptra's warm pixel-art dark tool suite, not a new brand. The brief's own visual direction wins: `--color-primary #a855f7` single accent, `--bg-body #120f17` base, Inter (established — the design-taste skill's "avoid Inter/lucide" defaults are overridden by explicit project convention), `--radius-md` for cards/inputs, `--radius-full` for pills (consistent radius rule: pills full, cards md, dialogs lg — documented and already app-wide).
- **One accent, locked**: purple is the ONLY accent; `--color-success`/`--color-danger` reserved for status semantics (done/error), matching converter.
- **Springs**: default critically damped (`bounce: 0`, `duration ~0.35`); bounce only for momentum interactions (ElasticSlider's release). The global reduced-motion rule + motion's `useReducedMotion` degrade gracefully.
- **Copy** (frontend-design): active voice, action verbs — button labels "Resize", "Download All (ZIP)", "Abort"; errors say what happened and how to fix ("Width must be between 1 and 16384"); empty state invites ("Drag images here or click to browse" — DropZone already does this).
- **No new cursors**: TargetCursor stays for tool-page consistency (`.cursor-target` on all interactive elements, `cursor: none`).
- **Mode-info popup feels physical**: spring scale entrance (see 5.3), `--shadow-lg` + `--radius-lg` dialog, `--shadow-glow` accent affordances — restrained, not decorative.
- **Aesthetic risk (one, justified)**: the actual-size results grid + shared-layoutId mode pill is the signature moment — everything else stays quiet and disciplined.

## 7. Dependencies & Risk

### Dependencies
- **Zero new npm packages.** Canvas `drawImage` + `toBlob` (PNG/JPEG) is universal; JSZip (`^3.10.1`) already installed via `createZip`; `heic2any` already installed (reused for HEIC inputs); `motion` + `gsap` already in use.
- Bundle impact: lazy-loaded via existing `lazyComponent` — zero main-bundle impact.

### Technical risks
- **Fit + JPEG letterbox bars** — PNG letterboxes transparent; JPEG has no alpha → bars render black. Scope says no background-color handling; either accept black bars (documented limitation + UI note), fill white pre-draw for JPEG when letterboxing (tiny amount of code, arguably "background color" scope creep), or size Fit output canvas to the fitted dimensions (breaks "exact dimensions" promise). **Decision needed at design phase.**
- **Cover crop math** — the only genuinely new geometry; pure + unit-testable (`computeResize` with known source/target/mode → exact source+dest rects).
- **Batch memory** — same exposure as converter (≤10 files / 200 MB, sequential queue, object-URL cleanup, canvas per file discarded after encode); no new risk.
- **Upscaling quality** — one-shot `drawImage` upscale; acceptable for v1 (icon-generator precedent), soft warning in UI.
- **Shared `FileList` prop / shared `.btn:active` / Dialog entrance CSS** — all additive, backward-compatible, converter tests guard the seams.

### Delivery
- **Estimate ~1,500–2,000 lines including tests** (pure geometry + adapter + hook + 3–4 components + page + wiring + ~7 test files) — well over the 400-line review budget → **chained PRs recommended**:
  - **PR 1** — `core/pure.ts` (modes/geometry/validation/presets) + `core/canvas.ts` (ResizeCanvasAdapter) + slim pipeline + tests (pure foundation, zero UI).
  - **PR 2** — `useResizer` + `ModeSelector` + `DimensionInputs` + `FormatSelector` + `ResultGrid` + `index.tsx` + tests (tool complete in isolation).
  - **PR 3** — registry/router/HomePage wiring + `registry.test.ts`/`router.test.tsx` updates + shared `.btn:active`/Dialog-entrance polish.
- Branch: from post-merge main (both sibling tools already merged).

## 8. Comparison with image-converter

### SIMPLER
- **No format conversion** — always Canvas → PNG/JPEG; no WebP/AVIF encoding matrix, no `DEFAULT_QUALITY` table beyond JPEG `0.92`.
- **No alpha handling** — no `needsBackground`, no `BackgroundColorDialog`, no `resolveBackground` pause; `formatSupportsAlpha` used only to pick the letterbox behavior note.
- **No AVIF capability gate** (`capabilities.ts` dropped).
- **HEIC** — either block or reuse `convertHeic`; reuse is one import (heic2any already bundled and used by both sibling tools).
- **Quality** — single `buildEncodeOptions` path; PNG quality always ignored.

### DIFFERENT
- **Dimension inputs** instead of format pills — W×H number fields with validation, presets, derived-display for proportional modes.
- **Mode selector** instead of format dropdown/Select — 5 geometry modes with an info Dialog, not a format picker.
- **Shared config, not per-file** — one W×H/mode/format/quality applies to every file (converter's per-file state is only status/output); config change invalidates all outputs via `resetForChange`.
- **Preview at actual size** — plain results grid (1:1 px) instead of the DepthCarousel.
- **Output filename** — `${base}.${format}` (same as converter; no size suffix).

## 9. Recommendation

Activate `IMAGE_RESIZER` as a **third tool reusing the image-converter seams**: new `src/tools/image-resizer/` with a pure `core/pure.ts` (`computeResize` geometry for the five modes + validation + presets), a `ResizeCanvasAdapter` composing the existing `BrowserCanvasAdapter.decode/encode` with one `drawImage` resize step, a trimmed `useResizer` batch hook (queue + abort + `resetForChange`, no alpha/background machinery), components (`ModeSelector` + info Dialog, `DimensionInputs` + presets, PNG/JPEG `FormatSelector` + ElasticSlider quality, actual-size `ResultGrid`), and registry/router wiring flipping the existing coming-soon entry to active. Reuse `createZip`, `limits`, `convertHeic`, `DropZone`, `FileList` (statusLabels prop), `DownloadButton`, `MetadataWarning`, UI primitives, `TargetCursor`, and the `.drop-zone`/`.file-card`/`.converter-progress`/`.dialog` CSS; add the gate-checked micro-interactions (shared-layoutId mode pill, staggered file-card entries, spring dialog, done-state scale-in, `:active` press feedback) with the existing global reduced-motion kill-switch. No new npm packages; chained PRs per the 400-line budget. **Open decision to carry into design**: Fit+JPEG letterbox color.

## 10. Ready for Proposal

**Yes.** Scope is crisp: batch upload → one shared W×H/mode/format/quality config → five pure geometry modes → PNG/JPEG via Canvas → actual-size grid + ZIP. Every reuse path, wiring point, animation, and risk is identified above; the only design-phase decision is Fit+JPEG letterbox behavior. Next phase: sdd-propose (intent/scope/approach, including the chained-PR slice plan and the delivery-strategy handoff).
