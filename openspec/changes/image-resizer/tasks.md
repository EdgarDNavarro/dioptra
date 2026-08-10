# Tasks: Image Resizer

## Review Workload Forecast

| Field | Value |
|-------|-------|
| Estimated changed lines | ~1300–1700 total (PR1 300–400 + PR2a 200–300 + PR2b 550–650 + PR3 250–350) |
| 800-line budget risk | Medium |
| Chained PRs recommended | Yes |
| Suggested split | PR1 core → PR2a hook → PR2b components+page → PR3 wiring |
| Delivery strategy | auto-chain |
| Chain strategy | stacked-to-main |

Decision needed before apply: No
Chained PRs recommended: Yes
Chain strategy: stacked-to-main
400-line budget risk: High

### Suggested Work Units

| Unit | Goal | Likely PR | Focused test command | Runtime harness | Rollback boundary |
|------|------|-----------|----------------------|-----------------|-------------------|
| 1 | Pure geometry core + canvas adapter | PR1 | `npx vitest run src/tools/image-resizer/core` | N/A — pure logic + mock canvas; no wired UI in PR1 | delete `src/tools/image-resizer/core/` |
| 2 | Batch hook: queue/abort/reset/HEIC reject | PR2a | `npx vitest run src/tools/image-resizer/useResizer.test.ts` | N/A — renderHook + fake adapter; page arrives in PR2b | delete `useResizer.ts` + test (unwired) |
| 3 | Components + ResizerPage | PR2b | `npx vitest run src/tools/image-resizer/components src/tools/image-resizer/index.test.tsx` | N/A — unroutable until PR3 registry wiring; integration via fake adapter | delete `components/` + `index.tsx` + `index.test.tsx` |
| 4 | Registry/router/FileList wiring | PR3 | `npx vitest run src/registry.test.ts src/router.test.tsx src/tools/image-converter/components/FileList.test.tsx` | `npm run dev` → `/tools/image-resizer`; `/image-resizer` redirects | revert registry/router + FileList prop |

## PR1: Core (300–400 lines, base = main)

- [x] T1.1 Create `src/tools/image-resizer/core/pure.ts`: types, `computeResize` (5 modes + letterbox flag for Fit+JPEG), `DIMENSION_PRESETS`, `validateDimensions`, `generateResizedFilename` (`{base}-{w}x{h}.{format}`)
- [x] T1.2 Create `core/pure.test.ts`: 5 spec scenarios (Fit→800×400 centered, Cover→1200×600 crop −200,0, Stretch→800×600, Width→800×400, Height→1200×600) + 1×1 Cover, portrait Fit letterbox, 16384 target, upscale flag, validateDimensions (0/empty/17000), presets, filename
- [x] T1.3 Create `core/canvas.ts`: `ResizeCanvasAdapter` interface + `BrowserCanvasAdapter` — white fill when `jpeg && fit`, `toBlob(quality)`, reuse `CanvasSource`/`hasAlphaFromCanvas`
- [x] T1.4 Create `core/canvas.test.ts`: mock canvas — white-fill jpeg+fit, no fill png-fit/jpeg-cover, quality passthrough to toBlob

## PR2a: Hook (200–300 lines, base = main, after PR1)

- [x] T2.1 Create `src/tools/image-resizer/useResizer.ts`: addFiles (limits 50MB/16384/10/200MB, HEIC reject "Use Image Converter", upscaled flag), for-await queue, abort, `resetForConfigChange` (no-op while processing), clearAll
- [x] T2.2 Create `useResizer.test.ts`: renderHook + fake adapter — queue order, abort keeps done, reset clears results keeps files, HEIC reject

## PR2b: Components + Page (550–650 lines, base = main, after PR2a)

- [ ] T2.3 Create `components/ModeSelector.tsx`: 5 pills + Info → Dialog (name, description, example), spring scale from icon, backdrop/Escape close
- [ ] T2.4 Create `components/ModeSelector.test.tsx`: 5 pills, dialog open, Escape close
- [ ] T2.5 Create `components/DimensionInputs.tsx`: W×H 1–16384, inline errors disable Resize, presets fill+select, custom overrides preset, Swap
- [ ] T2.6 Create `components/DimensionInputs.test.tsx`: empty/0/17000 disable + error, preset fills/selects, swap
- [ ] T2.7 Create `components/FormatSelector.tsx`: PNG/JPEG pills, ElasticSlider (JPEG only), Fit+JPEG note "White background added for JPEG output"
- [ ] T2.8 Create `components/FormatSelector.test.tsx`: slider hidden on PNG, note only jpeg+fit
- [ ] T2.9 Create `components/ResultGrid.tsx`: actual-size preview, "400×300 (from 2000×1000)" label, per-file download, stagger entry
- [ ] T2.10 Create `components/ResultGrid.test.tsx`: true-pixel size, label, download
- [ ] T2.11 Create `index.tsx`: `ResizerPage` (adapter injection): TargetCursor → config bar → DropZone → FileList (`statusLabels` Resizing/Resized) → Resize/Abort + "X of Y" → ResultGrid → ZIP (`resized-images.zip`)
- [ ] T2.12 Create `index.test.tsx`: drop → resize → grid → ZIP with fake adapter; abort keeps done

## PR3: Wiring (250–350 lines, base = main, after PR2b)

- [ ] T3.1 Modify `src/registry.tsx`: IMAGE_RESIZER route `/tools/image-resizer`, lazy, `metadataWarning`, move to `tools[]`
- [ ] T3.2 Modify `src/router.tsx`: redirect `image-resizer` → `/tools/image-resizer`
- [ ] T3.3 Modify `FileList.tsx`: optional `statusLabels?: Partial<Record<FileState['status'], string>>`, merged over `STATUS_LABELS`
- [ ] T3.4 Modify `src/index.css`: `.btn:active` press feedback, dialog entrance animation, resizer pills/dimension/result-grid classes
- [ ] T3.5 Update `src/registry.test.ts` + `src/router.test.tsx`: 3 tools, resizer entry, canonical + redirect routes
- [ ] T3.6 Update `FileList.test.tsx`: custom statusLabels render

## Threat Matrix

All rows N/A per design (declarative react-router record; no shell/VCS/exec boundary). No RED tasks.
