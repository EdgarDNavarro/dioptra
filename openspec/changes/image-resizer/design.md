# Design: Image Resizer

## Technical Approach

Activate the pre-registered `IMAGE_RESIZER` tool by mirroring image-converter's architecture: a pure geometry core (`computeResize` — one `drawImage` per mode), a `ResizeCanvasAdapter` reusing converter's `CanvasSource`/decode, a trimmed `useResizer` batch hook, and page components that reuse `DropZone`, `FileList`, `DownloadButton`, `MetadataWarning`, `TargetCursor`, `ElasticSlider`, `Dialog`, `createZip`, and `limits`. All 5 spec scenarios (2000×1000 → 800×600 per mode) are covered by the pure function (verified: Fit→800×400 centered, Cover→1200×600 crop −200,0, Stretch→800×600, Width-only→800×400, Height-only→1200×600). Rejects HEIC with a converter redirect message (proposal: HEIC reuse is out of scope). Zero new dependencies.

## Architecture Decisions

| # | Option | Tradeoff | Decision |
|---|--------|----------|----------|
| 1 | Geometry vs canvas-in-hook | Testability vs indirection | Pure `computeResize` in `core/pure.ts`, no canvas types — spec scenarios unit-test directly |
| 2 | Own adapter vs reuse `CanvasAdapter` | Same `decode`; resizer has no alpha prompt | New narrow `ResizeCanvasAdapter` (decode + resize); `BrowserCanvasAdapter` handles `toBlob`/white-fill, reusing `hasAlphaFromCanvas` only for `CanvasSource` compat |
| 3 | `upscaled` signal | src-vs-target vs draw-vs-src | `drawW > srcW \|\| drawH > srcH` — accurate for all 5 modes incl. Fit (100×100→800×600 warns) |
| 4 | File statuses for FileList | Resizer emits `processing`; FileList typed to converter's union | Reuse converter status union subset (`pending/decoding/encoding/done/error`); `statusLabels` prop maps `decoding/encoding → 'Resizing'`, `done → 'Resized'`. Type-safe, backward-compatible |
| 5 | `statusLabels` key type | `Record<string,string>` (brief) vs status union | `Partial<Record<FileState['status'], string>>` merged over `STATUS_LABELS` — strict typing, same seam |
| 6 | Config-change handling | Re-resize vs keep results | `resetForConfigChange()` clears results, keeps files; no-op while processing (mirrors converter's guard) |
| 7 | White fill for Fit+JPEG | Always vs only-with-letterbox | Fill canvas white before draw when `format=jpeg && mode=fit` (invisible when no letterbox); UI note "White background added for JPEG output" |
| 8 | HEIC handling | Reuse `convertHeic` (out of scope) vs reject | Reject in `useResizer.addFiles` with "Use Image Converter" message — DropZone's counter can't catch it (`isSupportedInput` admits heic) |

## Data Flow

```
FileList → useResizer.addFiles ──> FileState[] (pending, preview URL)
   (filters HEIC + limits; per-file upscaled flag from src vs target)
Resize click ──> queue: for-await over ids
   decode(blob) → CanvasSource → computeResize(srcW,srcH,targetW,targetH,mode)
   → adapter.resize(source, geom, format, quality) → Blob + filename + outputW/H
   → FileState done/error ──> ResultGrid (object URLs) + createZip → DownloadButton
```

## File Changes

| File | Action | Description |
|------|--------|-------------|
| `src/tools/image-resizer/core/pure.ts` | Create | Types, `DIMENSION_PRESETS`, `computeResize`, `generateResizedFilename`, `validateDimensions` |
| `src/tools/image-resizer/core/pure.test.ts` | Create | 100% geometry coverage — 5 modes + 1×1, portrait→landscape, 16384 target, upscale flag |
| `src/tools/image-resizer/core/canvas.ts` | Create | `ResizeCanvasAdapter` + `BrowserCanvasAdapter.resize` (white fill, toBlob) |
| `src/tools/image-resizer/core/canvas.test.ts` | Create | Mock adapter; white-fill & quality passthrough |
| `src/tools/image-resizer/useResizer.ts` | Create | Batch hook: shared config, queue, abort, `clearAll`, `resetForConfigChange`, HEIC reject |
| `src/tools/image-resizer/useResizer.test.ts` | Create | Queue/abort/keep-completed/config-reset tests |
| `src/tools/image-resizer/components/ModeSelector.tsx` | Create | 5 pills + Info icon → `Dialog` with spring scale (`motion`, `bounce: 0`) |
| `src/tools/image-resizer/components/DimensionInputs.tsx` | Create | W×H inputs, `validateDimensions` feedback, presets, Swap |
| `src/tools/image-resizer/components/FormatSelector.tsx` | Create | PNG/JPEG pills, `ElasticSlider` (JPEG only), white-bg note |
| `src/tools/image-resizer/components/ResultGrid.tsx` | Create | Actual-size grid, dims label "400×300 (from 2000×1000)", per-file download, stagger entry |
| `src/tools/image-resizer/index.tsx` | Create | `ResizerPage` w/ adapter injection; layout: TargetCursor → config bar → DropZone → FileList → Resize/Abort → ResultGrid → ZIP |
| `src/tools/image-resizer/index.test.tsx` | Create | Page integration with fake adapter |
| `src/components/../tools/image-converter/components/FileList.tsx` | Modify | Add optional `statusLabels` prop (default converter labels) |
| `src/registry.tsx` | Modify | `IMAGE_RESIZER`: route `/tools/image-resizer`, real `lazyComponent`, `metadataWarning: MetadataWarning`, move to `tools[]` |
| `src/router.tsx` | Modify | Legacy redirect `image-resizer → /tools/image-resizer` |
| `src/registry.test.ts` / `src/router.test.tsx` | Modify | 3-tool count, resizer entry, canonical + redirect routes |
| `src/index.css` | Modify | `.btn:active` press feedback, dialog entrance animation |

## Interfaces / Contracts

Types per the brief (see prompt §1 — `ResizeMode`, `OutputFormat`, `ResizeParams`, `ResizeResult`, `ComputeResizeInput/Output`, `ResizeCanvasAdapter`, `DIMENSION_PRESETS`). Deltas:

```ts
// Reuse converter boundaries; no new deps.
import { assertLimits, assertBatchLimits, checkDimensions } from '../../image-converter/core/limits'
import { createZip } from '../../image-converter/core/zip'
import type { CanvasSource } from '../../image-converter/core/canvas'

// FileList change (backward compatible):
interface FileListProps { files: FileState[]; onRemove: (id: string) => void; statusLabels?: Partial<Record<FileState['status'], string>> }
// label = statusLabels?.[file.status] ?? STATUS_LABELS[file.status]
```

`generateResizedFilename(original, w, h)`: `photo.png` → `photo-800x600.png` (base + `-{w}x{h}.{format}`). ZIP named `resized-images.zip`. Resizer passes `statusLabels={{ decoding: 'Resizing', encoding: 'Resizing', done: 'Resized' }}`.

## Testing Strategy

| Layer | What to Test | Approach |
|-------|-------------|----------|
| Unit | `computeResize` all 5 modes + spec scenarios (1×1 Cover, portrait Fit, 16384 target, upscale flag) | Pure table-driven `pure.test.ts` |
| Unit | `validateDimensions` (0, empty, 17000), filename gen, presets | `pure.test.ts` |
| Unit | `BrowserCanvasAdapter.resize` white-fill (jpeg+fit) + quality arg | Mock canvas (`canvas.test.ts`) |
| Hook | queue order, abort keeps done files, `resetForConfigChange` clears results not files, HEIC reject | `useResizer.test.ts` w/ fake adapter |
| Component | ModeSelector pills/Info dialog open+Escape, DimensionInputs validation/presets/swap, FormatSelector slider visibility, ResultGrid labels | Render tests w/ mock data |
| Integration | Full page: drop → resize → grid → ZIP with fake adapter | `index.test.tsx` |
| Wiring | registry 3 tools + resizer entry; router canonical route + legacy redirect | Update `registry.test.ts` / `router.test.tsx` |

## Threat Matrix

N/A — routing change is a declarative react-router record; no shell, subprocess, VCS/PR automation, or executable-classification boundary. Per-row: Documentation-like paths **N/A** (no execution of doc/markdown); Git repo selection **N/A** (no git invocation); Commit state **N/A**; Push state **N/A**; PR commands **N/A** (chained PRs are delivery workflow, not code boundaries).

## Migration / Rollout

No data migration. Rollback: revert registry/router → `comingSoon` (tool folder stays inert, lazy-loaded). Delivery: 3 chained PRs (core → tool → wiring), stacked to main per proposal; PR 2 at 700–900 lines exceeds the 400-line review budget — split into 2a (hook+tests) and 2b (components+page+tests) unless orchestrator grants `size:exception`.

## Open Questions

- [ ] Split PR 2 (hook vs components+page) to honor the 400-line budget, or accept `size:exception`?
- [ ] `upscaled` warning copy: per-file banner in FileList or only in ResultGrid card?
