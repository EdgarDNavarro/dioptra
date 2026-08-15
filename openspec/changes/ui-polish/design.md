# Design: UI Polish

## Technical Approach

Zero-functional-change visual/interaction overhaul. Sequence (from proposal): tokens + dead code first, then shared Pill/DropZone/downloadBlob, then ToolShell hero, then navbar + transitions, then TargetCursor. All motion gated by `prefers-reduced-motion`. All hover states move from JS handlers to CSS pseudo-classes. No new npm deps — `motion/react` (framer-motion re-export, already installed) supplies `useScroll`, `useMotionValueEvent`, `useReducedMotion` (verified in `node_modules`).

## Architecture Decisions

### D1 Shared Pill — replaces 4 duplications

| Option | Tradeoff | Decision |
|---|---|---|
| Keep 4 inline impls | Each has JS hover handlers; spec forbids | **Extract `ui/Pill.tsx`** |
| `filled`/`outline` only | Spec requires `chip` variant | **`filled \| outline \| chip`** |

Mapping: converter format pills → `outline` (selected = primary border + rgba tint, matches current); ModeSelector/FormatSelector → `filled` (selected = solid primary, #fff); SizeGrid/favicon buttons → `chip` (compact neutral). States CSS-only: `:hover:not(:selected):not(:disabled)`, `:focus-visible` ring, `:active` scale(.97), `:disabled` dim. `hint` renders `.pill__hint` below (replaces AVIF `title`); `aria-label` passthrough; selected = `aria-pressed`.

### D2 Shared DropZone (move image-converter's)

Converter DropZone already has keyboard support, drag state, skipped counter. Move to `src/components/ui/DropZone.tsx`; add `singleFile?: boolean` (slice(0,1); cleaner than `multiple={false}`) **plus** `accept`/`prompt`/`hint` passthroughs — required to preserve icon-gen's HEIC accept list and per-tool copy ("Drop an image…", "up to 50 MB, 10 files") once inline zones are removed. The passthroughs exceed the literal `singleFile`-only instruction — flagged in Open Questions.

### D3 ToolShell hero

Replace `.tool-shell__header` with `.tool-shell__hero`: 48×48 icon tile (`rgba(168,85,247,0.12)`, radius-lg) via `tool.icon`; h1 gradient title (linear-gradient `--color-primary → --color-accent`, clip-text, fs-3xl); description (`--text-dimmed`, fs-sm); `metadataWarning` unchanged below. `::before` radial-gradient overlay, `pointer-events: none`. No plan badge — spec omits it.

### D4 Navbar

- **Shadow**: `useScroll()` + `useMotionValueEvent` → `scrollY > 10` toggles `.site-header__inner--scrolled` (box-shadow md).
- **Breadcrumb**: `useParams` is unavailable at AppShell level (params live on the child tool route) → `useLocation()` + `tools.find(t => pathname.startsWith(t.route))`; render "Dioptra / Tool name" when matched. Tools nav link active for any `/tools/*` via manual prefix check (NavLink can't OR-match).
- **Reduced-transparency fallback**: `@supports not (backdrop-filter: blur(1px))` → solid `--bg-elevated`.

### D5 View Transitions + skeleton

`createBrowserRouter(routes, { viewTransition: true })`; root crossfade 200ms ease via `::view-transition-old(root)`/`new(root)`; `prefers-reduced-motion` → `animation: none`. Suspense fallback: `<Spinner/>` → minimal `.skeleton` shimmer block mirroring tool layout.

### D6 TargetCursor once in AppShell

Mount `<TargetCursor cursorColor="#a855f7" />` in AppShell; remove from all 3 tool pages. Gate: `useReducedMotion()` → render null. Delete `.cursor-target { cursor: none }` rule (redundant — JS sets body cursor:none while mounted; harmful when reduced-motion renders null); keep the class as hover-target marker. Remove `cursor-target` from HomePage tool cards (fixes invisible cursor; hero CTA flagged).

### D7 Tokens & theme

- themes.css: remove `--color-accent: var(--color-primary)` override (line 75) → lavender `#b497cf` (line 17) wins; `--bg-elevated: #211c2a` (vs `--bg-card #1b1722`); add JetBrains Mono `@import`.
- ThemeProvider → always-dark stub (no state/effect/localStorage/toggle); remove toggle button + `useTheme` from AppShell; delete `.theme-toggle-btn` CSS; update tests.
- index.css: `scroll-padding-top: 5rem` on `html`.

### D8 Orphans + dead rules

Delete OutputPreview, ConversionOptions, BackgroundColorDialog + tests. **Gotcha**: `image-converter/index.tsx` imports `PRESET_BACKGROUNDS` from BackgroundColorDialog → move constant inline before deleting. Delete `.converter-page*` + `.output-preview*` + `.bg-swatch*` + `.conversion-options__note` (all dead; the last three exceed the literal instruction — confirm).

### D9 Broken CSS + quick wins

`.tooltip`/`.tooltip__bubble` (absolute, bg-elevated, border, hover/focus opacity, pointer-events none); `.select__listbox` (absolute, bg-elevated, border, z-50, max-h 200px, overflow-y auto); `.file-list__empty` (centered, dimmed, sp-8 pad); `.step-card__icon` (rgba tile). `ButtonSize` +`'lg'`; `.btn:active` scale(.97); hero CTA `#9333ea` → `var(--color-primary)` (hover becomes color-equal — translateY + glow carry feedback; `.btn--primary:hover` same pattern, flagged); footer `margin-top: var(--sp-12)`; remove `.app-shell` class ref; ElasticSlider wrapper margins `sp-8 → sp-3`.

### D10 downloadBlob + field-label (spec req 3)

New `src/utils/download.ts`: `downloadBlob(blob, filename)` (object-URL + anchor click). Refactor DownloadButton + resizer/icon-gen inline handlers. `.field-label` class (fs-sm, dimmed, 600, mb-sp-2) replaces inline label styles.

## Data Flow

```
AppShell (once): navbar ──useScroll──► scrolled shadow
                 ├──useLocation + registry──► breadcrumb
                 └──<TargetCursor/> (reduced-motion → null)
/tools/:toolId ─► ToolRoute ─► ToolShell(hero: icon|title|desc|warning) ─► tool page
tool page ─► Pill(selected|disabled|hint) ──onSelect──► hook state
          ─► DropZone(singleFile|multiple) ──onAddFiles──► hook state
download ─► downloadBlob(blob, filename)
```

## File Changes

| File | Action | Description |
|---|---|---|
| `src/components/ui/Pill.tsx` | Create | Shared pill + hint |
| `src/components/ui/DropZone.tsx` | Move | From image-converter; +singleFile/accept/prompt/hint |
| `src/utils/download.ts` | Create | downloadBlob util |
| `src/components/layout/ToolShell.tsx` | Modify | Hero header |
| `src/components/layout/AppShell.tsx` | Modify | TargetCursor, breadcrumb, shadow, drop toggle + `.app-shell` |
| `src/router.tsx` | Modify | viewTransition + skeleton fallback |
| `src/providers/ThemeProvider.tsx` | Modify | Always-dark stub |
| `src/styles/themes.css` | Modify | Accent/elevated tokens, mono import |
| `src/index.css` | Modify | Pill/tooltip/select/file-list/step-card, VT, scroll-padding, btn active, footer, dead rules, cursor rule |
| `src/tools/image-converter/index.tsx` | Modify | Pill, PRESET_BACKGROUNDS inline, slider margins |
| `src/tools/image-converter/components/DownloadButton.tsx` | Modify | downloadBlob |
| `src/tools/image-resizer/{index.tsx, ModeSelector, FormatSelector}` | Modify | Shared DropZone, Pill, downloadBlob |
| `src/tools/icon-generator/{index.tsx, SizeGrid}` | Modify | Shared DropZone (singleFile), Pill, downloadBlob |
| `src/components/HomePage.tsx` | Modify | Remove cursor-target |
| Tests (ui, AppShell, ThemeProvider, ToolShell, DropZone, converter index) | Modify | Pill/DropZone/breadcrumb/stub updates |
| `OutputPreview`, `ConversionOptions`, `BackgroundColorDialog` (+tests) | Delete | Orphans |

## Interfaces / Contracts

```ts
interface PillProps {
  selected?: boolean; disabled?: boolean; hint?: string;
  onSelect: () => void; 'aria-label'?: string; children: ReactNode;
  variant?: 'filled' | 'outline' | 'chip';
}
interface DropZoneProps {
  onAddFiles: (files: File[]) => void; fileCount: number;
  disabled?: boolean; multiple?: boolean; singleFile?: boolean;
  accept?: string; prompt?: string; hint?: string;
}
function downloadBlob(blob: Blob, filename: string): void;
```

Pill CSS: `.pill` (inline-flex, gap, padding, radius-full, fs-xs, transition .15s); `--outline` border-only unselected; `--filled` same unselected; selected → outline: primary border + `rgba(168,85,247,0.15)` bg + primary text; filled: solid primary, #fff; `:hover:not(.pill--selected):not(:disabled)` → primary border/text; `:focus-visible` 2px ring + 2px offset; `:active` scale(.97); `:disabled` opacity .4, not-allowed; `.pill__hint` fs-xs, dimmed, mt-1.

## Testing Strategy

| Layer | What | How |
|---|---|---|
| Unit | Pill variants/selected/disabled/hint/aria; DropZone singleFile; downloadBlob | ui.test.tsx + userEvent |
| Component | Breadcrumb, no toggle, TargetCursor once, ToolShell hero, ThemeProvider stub | AppShell/ToolShell/ThemeProvider tests |
| Regression | Orphan deletion (PRESET_BACKGROUNDS move), pill labels/roles + AVIF hint preserved | Full suite; converter index.test |
| Manual | CSS pseudo-states, VT crossfade, token diffs | Screenshot compare (proposal) |

## Threat Matrix

N/A — no routing commands, shell, subprocesses, VCS/PR automation, executable-file classification, or process-integration boundary (in-app React Router option is not shell routing).

## Migration / Rollout

No data migration. Per-commit revert by area (tokens → components → shell → router). Line budget: proposal forecasts 800–1200 (cap 800) vs the 400-line guard — sdd-tasks MUST forecast chain vs exception before apply.

## Open Questions

- [ ] DropZone `accept`/`prompt`/`hint` passthrough — required to remove inline zones without copy/accept regressions; approve?
- [ ] `chip` variant: spec requires it; launch API lists only `filled|outline` — confirm chip included.
- [ ] Hero CTA (and `.btn--primary:hover`) `#9333ea` → primary makes hover color-equal — keep translateY + glow only, or add a hover token?
- [ ] Plan badge in hero: proposal mentions, spec omits — skip?
- [ ] Delete `.output-preview*`, `.bg-swatch*`, `.conversion-options__note` beyond `.converter-page*`?
