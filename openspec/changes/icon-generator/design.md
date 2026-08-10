# Design: Icon Generator

## Technical Approach

Single-file pipeline reusing image-converter seams: `DropZone(multiple={false})` → limits → format detect → HEIC normalize → decode → center-crop to square → 8 sequential PNG encodes → `buildIco(16/32/48)` → ZIP assembled in the page. Pure cores (`ico.ts`, `pure.ts`) plus adapter-injected canvas keep every module jsdom-testable with a fake adapter. `image-converter/core/{limits,zip,heic,pure}` imported as-is; its `canvas.ts` untouched. Delivered as 3 chained PRs (core → tool page → wiring).

## Architecture Decisions

### Decision: Adapter seam for canvas work

| Option | Tradeoff | Decision |
|---|---|---|
| Direct canvas calls in hook | Not jsdom-testable | **IconCanvasAdapter** injected into page/hook |
| Reuse `CanvasAdapter` (decode→CanvasSource, encode) | Encode is format-generic; need crop + resize stages | Own narrow interface, mirrors `CanvasAdapter` precedent |

Rationale: `useConverter`/`ConverterPage` prove the fake-adapter pattern; spec scenarios (crop, upscale, max input) need fake `ImageData`/`Blob` control.

### Decision: `buildIco` is PNG-embedded only

| Option | Tradeoff | Decision |
|---|---|---|
| PNG entries only | No legacy Windows XP shell support; zero deps | **PNG-embedded** (16/32/48) |
| BMP/DIB fallback entries | Compatibility, but doubles encoder surface | Deferred (proposal Out) |

Rationale: modern browsers/Windows 10+ render PNG-in-ICO; byte-level tests make regression cheap.

### Decision: Browser decode composes `BrowserCanvasAdapter.decode`

| Option | Tradeoff | Decision |
|---|---|---|
| Compose base decode → canvas `toBlob` → object URL → `Image` | One PNG encode+decode round-trip; heavy at 16384² | **Compose** (scope directive) |
| Direct object-URL decode | Skips base seam; lighter memory | Fallback only |

Rationale: honors the launch scope and reuses base error semantics. Risk flagged in Open Questions with a one-line fallback (interface unchanged).

### Decision: ZIP built in page, not hook

| Option | Tradeoff | Decision |
|---|---|---|
| Page `useEffect` builds zip via `createZip` | Mirrors converter; `createZip` mockable in render tests | **Page** |
| Hook builds zip at done | Fatter hook state | Rejected |

Rationale: `index.test.tsx` already mocks `createZip`; keeps the hook pure.

### Decision: MetadataWarning via registry field

`ICON_GENERATOR.metadataWarning: MetadataWarning` — ToolShell renders it automatically, zero page code, same as image-converter.

### Decision: One square `ImageData` feeds all 8 resizes

`cropToSquare` → `ImageData` (side = min(w,h)) once; `resizeTo(imageData, size)` → PNG `Blob` with `imageSmoothingQuality:'high'`. One decode, one crop, N encodes; fake testable.

### Decision: SizeGrid owns preview object URLs

Creates/revokes URLs in `useEffect` keyed on result blobs (converter's `outputUrls` pattern, self-contained).

### Decision: Single-file state machine

`idle → processing → done | error`, plus `reset()`. Spec is strictly single-image; converter's batch queue is out of scope.

## Data Flow

```
File ─▶ process() ─▶ assertLimits / detectFormat / convertHeic?
        ─▶ adapter.decode ─▶ img ─▶ checkDimensions
        ─▶ cropToSquare ─▶ square ImageData (cropped flag)
        ─▶ resizeTo ×8 ─▶ PNG blobs ─▶ buildIco(16/32/48) ─▶ favicon.ico
        ─▶ result{8 pngs, favicon, cropped, upscaled, dims} ─▶ status 'done'
index.tsx ─▶ SizeGrid (8 tiles) + DownloadButton(favicon) + useEffect createZip ─▶ app-icons.zip
```

## File Changes

| File | Action | Description |
|---|---|---|
| `src/tools/icon-generator/core/pure.ts` | Create | Sizes, `IconResult`, `generateFilename`, filename constants |
| `src/tools/icon-generator/core/ico.ts` | Create | Pure `buildIco` DataView assembly |
| `src/tools/icon-generator/core/canvas.ts` | Create | `IconCanvasAdapter` + `BrowserIconCanvasAdapter` |
| `src/tools/icon-generator/useIconGenerator.ts` | Create | State machine + pipeline |
| `src/tools/icon-generator/components/SizeGrid.tsx` | Create | 8-tile labeled grid, pixelated ≤64px, per-tile download |
| `src/tools/icon-generator/index.tsx` | Create | Page: DropZone/Spinner/SizeGrid/errors/Start Over |
| `core/{pure,ico,canvas}.test.ts`, `useIconGenerator.test.ts`, `index.test.tsx`, `components/SizeGrid.test.tsx` | Create | 6 test files |
| `src/tools/image-converter/components/DropZone.tsx` | Modify | Add `multiple?: boolean` (default `true`) |
| `src/tools/image-converter/components/DropZone.test.tsx` | Modify | Cover `multiple={false}` |
| `src/registry.tsx` | Modify | Activate `ICON_GENERATOR` in `tools[]`, drop `comingSoon` |
| `src/registry.test.ts` | Modify | 2 tools; icon-generator entry |
| `src/router.tsx` | Modify | `/icon-generator` → `/tools/icon-generator` |
| `src/router.test.tsx` | Modify | New-tool render + legacy redirect |

## Interfaces / Contracts

```ts
// core/pure.ts
export const ICON_SIZES: readonly number[] = [16, 32, 48, 64, 128, 256, 512, 1024]
export const FAVICON_SIZES: readonly number[] = [16, 32, 48]
export const FAVICON_FILENAME = 'favicon.ico'
export const ZIP_FILENAME = 'app-icons.zip'
export interface IconResult { size: number; filename: string; blob: Blob }
export function generateFilename(original: string, size: number): string // 'photo-512.png'

// core/ico.ts — ICONDIR(6) + ICONDIRENTRY×N(16) + PNG payloads; width/height 0 ⇒ 256
export function buildIco(entries: { width: number; height: number; png: Uint8Array }[]): Uint8Array

// core/canvas.ts
export interface IconCanvasAdapter {
  decode(blob: Blob): Promise<HTMLImageElement>
  cropToSquare(img: HTMLImageElement): Promise<ImageData>   // centered; side = min(w,h)
  resizeTo(imageData: ImageData, size: number): Promise<Blob> // image/png, smoothing 'high'
}
export class BrowserIconCanvasAdapter implements IconCanvasAdapter {}

// useIconGenerator.ts
export type IconStatus = 'idle' | 'processing' | 'done' | 'error'
export interface IconGenerationResult {
  pngs: IconResult[]          // 8, ascending
  favicon: IconResult         // image/x-icon blob
  cropped: boolean; upscaled: boolean   // source side < 1024
  originalWidth: number; originalHeight: number
}
// API: process(file): Promise<void>; reset(): void
// error: 'unsupported input format' | LimitError message | 'dimension exceeds 16384px limit' | decode failure text
```

## Testing Strategy

| Layer | What | How |
|---|---|---|
| Unit `ico.test.ts` | Magic bytes `00 00 01 00`, count=3, entry offsets (6+48 start), PNG sigs at each offset, 256→0 encoding, LE u32 | Raw byte asserts on `buildIco` output |
| Unit `pure.test.ts` | 8 ascending sizes incl. 16/1024; `FAVICON_SIZES ⊆ ICON_SIZES`; filename/constants | Plain asserts |
| Unit `canvas.test.ts` | `cropToSquare` center drawImage coords; `resizeTo` sets size + `imageSmoothingQuality:'high'` + toBlob png | Stubbed 2d context (precedent `canvas.test.ts`) |
| Unit `useIconGenerator.test.ts` | Transitions: success (8+ico, cropped/upscaled flags), unknown format, oversize, HEIC via mocked `convertHeic`, decode failure→error→retry, `reset()` | `renderHook` + fake adapter, gated decode |
| Render `index.test.tsx` | idle=DropZone; processing=spinner; done=SizeGrid(8)+ZIP+favicon+Start Over; error=alert+retry; Canvas-unsupported degradation | Fake adapter; mock `createZip`, `convertHeic` |
| Render `SizeGrid.test.tsx` | 8 tiles, "512×512" labels, pixelated class ≤64, click→`onDownloadSingle`, URL create/revoke | Fake results |
| Registry/router | 2 tools, no `comingSoon`, lazy resolves; `/tools/icon-generator` renders; `/icon-generator` redirect | Update existing suites |

## Threat Matrix

| Boundary | Applicability | Reason |
|---|---|---|
| Documentation-like paths | N/A | No shell/exec classification |
| Git repository selection | N/A | No VCS subprocess |
| Commit state | N/A | No VCS automation |
| Push state | N/A | No VCS automation |
| PR commands | N/A | No PR/argument composition |

The only "routing" is client-side react-router (`/icon-generator` redirect); the matrix's command/process boundaries do not apply — no shell, subprocess, VCS/PR, or executable boundary exists. No manufactured tasks.

## Migration / Rollout

No data migration. Rollback: revert registry/router — `ICON_GENERATOR` back to `comingSoon`; tool folder stays inert (lazy-loaded, zero main-bundle impact).

## Open Questions

- [ ] 16384² max-input: browser decode's `toBlob` bridge allocates ~1GiB RGBA (plus crop `getImageData`). If the RED max-input test OOMs, fall back to direct object-URL decode — interface unchanged, `canvas.ts` only.
- [ ] PNG-only ICO legacy-Windows-shell support is deferred per proposal — confirm acceptable.
