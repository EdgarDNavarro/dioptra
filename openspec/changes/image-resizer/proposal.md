# Proposal: Image Resizer

## Intent

Activate the pre-registered `IMAGE_RESIZER` tool (currently `comingSoon`) as Dioptra's third live tool, completing the image triad alongside Image Converter and Icon Generator. Batch-resize images to exact dimensions via five geometry modes (Fit / Cover / Stretch / Width-only / Height-only) — client-side Canvas API, PNG/JPEG output, ZIP download, zero uploads, zero new dependencies.

## Scope

**In**
- `src/tools/image-resizer/` — index, `useResizer`, ModeSelector, DimensionInputs, FormatSelector, ResultGrid, core (pure, canvas, pipeline); reuse converter's limits/zip/heic
- 5 resize modes + Info dialog explaining each
- W×H inputs with validation (1–16384) + preset chips (1920×1080 … 256×256)
- PNG/JPEG pills; ElasticSlider quality (JPEG only)
- Per-file status cards; actual-size preview grid; batch ZIP + per-file downloads
- Metadata-loss warning (EXIF/ICC); upscale warning
- Registry/router wiring + legacy redirect; FileList `statusLabels` prop
- Micro-interactions; shared `.btn:active` + dialog-entrance CSS

**Out**
- AVIF/WebP output; per-file format options; background-color/alpha handling
- HEIC input (reuse `convertHeic` instead of rejecting)

## Capabilities

No `openspec/specs/` exists yet (sdd-init baseline missing — same as icon-generator).
- **New** — `image-resizing`: batch → exact W×H via 5 modes, PNG/JPEG output, ZIP download; dimension validation, presets, metadata/upscale warnings
- **Modified** — None

## Approach

Mirror image-converter: pure `computeResize` geometry core (one `drawImage` per mode, unit-testable), `ResizeCanvasAdapter` composing `BrowserCanvasAdapter.decode/encode`, trimmed `useResizer` batch hook (queue + abort + `resetForChange`; no alpha/background machinery). Reuse `createZip`, `limits`, `convertHeic`, DropZone, FileList (`statusLabels`), DownloadButton, MetadataWarning, TargetCursor, ElasticSlider. Design: purple-accent dark theme; springs `bounce: 0` (momentum only); mode-pill `layoutId` spring; mode-info dialog scales from Info icon; actual-size results grid (no carousel).

**Key decision**: Fit + JPEG letterbox pre-fills white before drawing + "white background" UI note.

## Delivery Plan

Chained PRs (stacked-to-main; 400-line budget guard):
1. Core: pure + canvas + pipeline + tests (~300–400)
2. Tool: hook + components + page + tests (~700–900)
3. Wiring: registry/router/tests + polish (~250–350)

## Affected Areas

| Area | Impact |
|---|---|
| `src/tools/image-resizer/*` | New |
| `src/registry.tsx` / `src/router.tsx` | Modified — activate + redirect |
| `src/components/FileList.tsx` | Modified — `statusLabels` prop |
| `src/index.css` | Modified — `.btn:active`, dialog entrance |
| `src/registry.test.ts` / `src/router.test.tsx` | Modified |

## Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| Cover crop math errors | Low | Pure geometry + unit tests |
| Fit+JPEG letterbox color | Low | Resolved: white pre-fill + UI note |
| Batch memory | Low | Same caps/queue as converter |
| Upscale softness | Med | One-shot drawImage OK for v1; soft warning |
| FileList prop regression | Low | Converter tests guard seam |

## Rollback Plan

Revert registry/router: `IMAGE_RESIZER` back to `comingSoon`. Tool folder stays inert — lazy-loaded, zero main-bundle impact.

## Dependencies

- Zero new npm packages (JSZip, heic2any, motion, gsap already installed)
- `openspec/specs/` baseline missing — bootstrap before sdd-spec

## Success Criteria

- [ ] Batch resizes to exact W×H across all 5 modes; grid shows true 1:1 pixels
- [ ] PNG preserves alpha; JPEG quality slider applies; Fit+JPEG shows white bars
- [ ] Invalid dims blocked with inline errors; upscale/EXIF warnings shown
- [ ] ZIP + per-file downloads correct; registry/router tests green
- [ ] Coming-soon section shows only PDF Compressor
