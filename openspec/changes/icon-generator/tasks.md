# Tasks: Icon Generator

## Review Workload Forecast

| Field | Value |
|-------|-------|
| Estimated changed lines | ~950–1400 (PR1 250–350 + PR2 500–700 + PR3 200–350) |
| 800-line budget risk | High |
| Chained PRs recommended | Yes |
| Suggested split | PR1 core → PR2 tool page → PR3 wiring |
| Delivery strategy | auto-chain |
| Chain strategy | stacked-to-main |

Decision needed before apply: No
Chained PRs recommended: Yes
Chain strategy: stacked-to-main
400-line budget risk: High

### Suggested Work Units

| Unit | Goal | Likely PR | Focused test command | Runtime harness | Rollback boundary |
|------|------|-----------|----------------------|-----------------|-------------------|
| 1 | Pure core: sizes, filenames, `buildIco` | PR1 | `npx vitest run src/tools/icon-generator/core` | N/A — pure byte/string logic, unit tests prove; no browser boundary | delete `src/tools/icon-generator/core/` |
| 2 | Tool page: adapter, hook, SizeGrid, index | PR2 | `npx vitest run src/tools/icon-generator` | `npm run dev` → `/tools/icon-generator`, drop JPEG → 8 tiles + ZIP + ico | delete `src/tools/icon-generator/` (unwired) |
| 3 | Wiring: registry, router, DropZone prop | PR3 | `npx vitest run src/registry.test.ts src/router.test.tsx src/tools/image-converter/components/DropZone.test.tsx` | `npm run dev` → `/icon-generator` redirects; converter still multi-drops | revert registry/router + DropZone prop |

## PR1: Core — pure/ico (250–350 lines, base = main)

- [x] T1.1 Create `src/tools/icon-generator/core/pure.ts`: `ICON_SIZES` [16..1024], `FAVICON_SIZES`, filename constants, `IconResult`, `generateFilename()` → `{base}-{size}.png`
- [x] T1.2 Create `src/tools/icon-generator/core/pure.test.ts`: 8 ascending sizes, `FAVICON_SIZES ⊆ ICON_SIZES`, filename/constants
- [x] T1.3 Create `src/tools/icon-generator/core/ico.ts`: pure `buildIco()` — ICONDIR(6) + 16-byte entries + PNG payloads, DataView LE u32, 0⇒256
- [x] T1.4 Create `src/tools/icon-generator/core/ico.test.ts`: magic `00 00 01 00`, count=3, payload offset 6+48, PNG sigs, LE u32

## PR2: Tool Page (500–700 lines, base = main, after PR1)

- [ ] T2.1 Create `src/tools/icon-generator/core/canvas.ts`: `IconCanvasAdapter` (decode, cropToSquare, resizeTo) + `BrowserIconCanvasAdapter`
- [ ] T2.2 Create `src/tools/icon-generator/core/canvas.test.ts`: stubbed 2d ctx — center crop coords, resize size + `imageSmoothingQuality:'high'` + toBlob png
- [ ] T2.3 Create `src/tools/icon-generator/useIconGenerator.ts`: `idle→processing→done|error` + `reset()`; limits/format/HEIC/decode/crop/resize×8/`buildIco`; error strings per design
- [ ] T2.4 Create `src/tools/icon-generator/useIconGenerator.test.ts`: `renderHook` + fake adapter — success flags, unknown format, oversize, HEIC mock, decode-fail→retry, `reset()`
- [ ] T2.5 Create `src/tools/icon-generator/components/SizeGrid.tsx`: 8 labeled tiles, pixelated ≤64, per-tile download, URL create/revoke
- [ ] T2.6 Create `src/tools/icon-generator/components/SizeGrid.test.tsx`: 8 tiles, "512×512" labels, pixelated class, download click, URL lifecycle
- [ ] T2.7 Create `src/tools/icon-generator/index.tsx`: DropZone(multiple={false})/Spinner/SizeGrid/errors/Start Over; ZIP in `useEffect` via `createZip`
- [ ] T2.8 Create `src/tools/icon-generator/index.test.tsx`: idle/processing/done/error/retry + canvas-unsupported degradation; mock `createZip`, `convertHeic`

## PR3: Wiring (200–350 lines, base = main, after PR2)

- [ ] T3.1 Modify `src/tools/image-converter/components/DropZone.tsx`: add `multiple?: boolean` default `true`, apply to input
- [ ] T3.2 Update `src/tools/image-converter/components/DropZone.test.tsx`: cover `multiple={false}`
- [ ] T3.3 Modify `src/registry.tsx`: ICON_GENERATOR route/lazy/`metadataWarning`, drop `comingSoon`, add to `tools[]`
- [ ] T3.4 Update `src/registry.test.ts`: 2 tools, no `comingSoon`, lazy resolves
- [ ] T3.5 Modify `src/router.tsx`: `/icon-generator` → `/tools/icon-generator` redirect
- [ ] T3.6 Update `src/router.test.tsx`: new-tool render + legacy redirect

## Threat Matrix

All rows N/A per design (no shell/exec/VCS/PR boundary). No RED tasks.
