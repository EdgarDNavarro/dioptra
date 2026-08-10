# Proposal: Icon Generator

## Intent

One upload → 8 app-icon PNGs (16–1024 px) + multi-res `favicon.ico` + ZIP bundle. Activates the pre-registered `ICON_GENERATOR` tool (currently `comingSoon`) as Dioptra's second live tool, reusing image-converter seams. Only genuinely new capability: a client-side ICO container builder (Canvas can't emit ICO).

## Scope

**In**
- `src/tools/icon-generator/` — index, useIconGenerator, SizeGrid, core (ico, canvas, pure)
- Pure `buildIco` (PNG-embedded entries, zero deps)
- 8 PNG sizes + favicon.ico (16/32/48) + `app-icons.zip`
- Center-crop-to-square + soft upscale warning
- Registry/router wiring + legacy redirect
- 6 new test files + registry/router test updates

**Out**
- BMP/DIB ICO encoding (legacy Windows shell) — deferred
- Batch/multi-file flow, format/quality options, alpha-flatten prompts
- Shared `src/lib/` extraction (YAGNI until 3rd tool)
- HomePage copy genericization

## Capabilities

No `openspec/specs/` exists (sdd-init baseline missing — see Dependencies).
- **New** — `icon-generation`: single-image → 8 PNGs + favicon.ico + ZIP, crop/upscale behavior
- **Modified** — None

## Approach

Single-file flow mirroring converter: DropZone(`multiple={false}`) → limits → `BrowserCanvasAdapter.decode` → center-crop square → 8 sequential PNG encodes → `buildIco(16/32/48)` → `createZip`. Adapter injection + pure cores keep jsdom tests fake-adapter driven. `image-converter/core/{limits,zip}` imported as-is; its `canvas.ts` untouched.

## Delivery Plan

Chained PRs (stacked-to-main, image-converter precedent; auto-chain confirmed):
1. Core: `ico.ts` + `pure.ts` + tests (~250–350)
2. Tool: canvas + hook + SizeGrid + index + tests (~500–700)
3. Wiring: registry/router + DropZone prop + integration tests (~200–350)

## Affected Areas

| Area | Impact |
|---|---|
| `src/tools/icon-generator/*` | New (~1,200–1,600 lines w/ tests) |
| `src/registry.tsx` | Modified — activate entry |
| `src/router.tsx` | Modified — legacy redirect |
| `DropZone` | Modified — `multiple?: boolean` (default true) |

## Risks

| Risk | Likelihood | Mitigation |
|---|---|---|
| ICO byte errors | Low | Byte-level unit tests (magic, count, offsets, PNG sigs) |
| Downscale aliasing | Low | `imageSmoothingQuality:'high'`; iterative halving later |
| Confusion w/ Image Resizer | Med | Distinct copy: app icons + favicon.ico + ZIP |

## Rollback Plan

Revert registry/router: `ICON_GENERATOR` back to `comingSoon`. Tool folder stays inert — lazy-loaded, zero main-bundle impact.

## Dependencies

- Baseline `feat/image-converter-foundation` (HEAD `0f630f6`) — working tree currently dirty (~1.8k uncommitted lines + untracked `openspec/`); commit WIP before branching
- **sdd-init baseline missing**: no `openspec/config.yaml` / `specs/` — bootstrap before sdd-spec
- No new npm packages

## Success Criteria

- [ ] 8 PNGs + favicon.ico + ZIP download correctly
- [ ] ICO passes byte-level tests and renders in browsers
- [ ] Non-square inputs center-cropped; <1024 px shows upscale note
- [ ] Registry/router tests green; legacy redirect works

## Open Questions

- Center-crop-to-square: **confirmed** (industry standard, stated in UI)
- sdd-init baseline: run now, or defer to sdd-spec?
