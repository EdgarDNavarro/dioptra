# SDD Exploration — `ui-polish` (Dioptra)

> Scope: design-only polish pass. Tool pages must reach home-page quality, the floating navbar gets micro-interactions (blur/transparency + hero intact), no home elements removed, zero functional changes.
> Design Read (per design-taste-frontend §0.B): "Reading this as: a dark-tech client-side image utility suite (**Operate** mode), premium glassy dark language, leaning toward the existing token system with Motion/GSAP reserved for restrained micro-interactions. **Redesign — preserve**: polish, don't overhaul."
> Dials: VARIANCE ~5 (match existing), MOTION ~5 (match+1, but gated — see §6), DENSITY ~4 (match).
> Note: the 45-issue audit document was not found in the repo (`**/*audit*` → nothing; `.agents/` has no audit file). Findings below are derived from the enumerated audit categories plus a fresh read of the code. The audit's structural claims should be spot-checked against this document before spec work.

## 1. Current State

### 1.1 Design system
- `src/styles/themes.css` — single `:root` block, **dark-only tokens**. No `[data-theme="light"]` block exists. Purple accent `--color-primary: #a855f7`; backgrounds `--bg-body: #120f17`, `--bg-card: #1b1722`, `--bg-elevated: #1b1722` (**identical to bg-card**), `--bg-hover: #373044`; borders `--border-primary` = `--border-secondary` = `--border-subtle` = `#2f293a` (three names, one value); radius sm 6 / md 10 / lg 16 / xl 24 / full 9999; transitions fast 150 / base 250 / slow 400 ms `ease`.
- **Token collision (confirmed)**: `--color-accent: #b497cf` (line 17) is redefined to `var(--color-primary)` in the "Backward compat" block (line 75). Later `:root` declaration wins → `--color-accent` resolves to purple `#a855f7`. The muted-lavender intent is unreachable via `--color-accent`; only `--color-accent-muted`/`--color-accent-dim` still carry `#b497cf`. Components rendering "informational" text with `var(--color-accent, #b497cf)` actually render purple.
- **Fonts**: Google Fonts `@import` loads **Inter only** (400–800). `--font-mono: 'JetBrains Mono', 'Fira Code', ui-monospace, monospace` names fonts that are **never loaded** → all mono UI (dimension inputs, presets, sizes, examples) falls back to the system mono.
- `src/index.css` — 717 lines; global `@media (prefers-reduced-motion: reduce)` kill-switch (0.01ms) covers CSS animations/transitions only. `html { scroll-behavior: smooth }` is **not** reduced-motion-gated and there is **no scroll-margin/padding** for anchor targets.

### 1.2 Shell & routing
- `AppShell.tsx` — floating navbar: `position: fixed; top: var(--sp-4)`, centered pill, `max-width: 1100px`, `backdrop-filter: blur(16px)`, `border: 1px solid var(--border-subtle)`, radius-lg. Nav = brand + 2 NavLinks (Home, Tools→/tools/image-converter) + theme-toggle button. `.header-link--active` exists via NavLink `isActive`. Nav pill height ≈ 62px (inside the 64–72px design-skill target; no change needed).
- `router.tsx` — react-router-dom **v7.18** (`createBrowserRouter`); lazy tool pages under `<Suspense fallback={<Spinner />}>`; bare Spinner with no layout = abrupt CLS jump on first tool nav. No transition wrappers anywhere. v7 supports the View Transitions API via `<Link viewTransition>` / `useNavigate(..., { viewTransition: true })`.
- `ToolShell.tsx` — header is just `tool.name` + metadata-warning slot. No icon, no description, no plan badge. Flat vs. home hero.
- `ThemeProvider.tsx` — toggles `dark|light`, sets `document.documentElement.dataset.theme`, persists to localStorage. **The toggle is a visual no-op**: no light tokens exist, so "light" renders the same dark palette. Test file `ThemeProvider.test.tsx` asserts toggle behavior.

### 1.3 Tool pages — three different visual dialects
All three tools are **predominantly inline-styled** (converter `index.tsx` 28 inline `style={{}}` blocks, resizer 23, icon-generator 18, plus 35 more across their components), with token fallback hexes baked into every `var(--x, #hex)` call (see §5.1). Because fallbacks are everywhere, tokens can drift without visible breakage — the `--color-accent` collision is invisible in practice, which is why it survived.

- **image-converter** (reference tool): format pills (inline, outline style: 1px border / 2px primary border + `rgba(168,85,247,0.15)` bg when selected), inline quality (ElasticSlider), inline background swatches, class-based `DropZone` + `FileList`, `DepthCarousel` results, `TargetCursor`. **Orphaned components**: `OutputPreview.tsx`, `ConversionOptions.tsx`, `BackgroundColorDialog.tsx` (only its `PRESET_BACKGROUNDS` constant is imported) — all three are no longer referenced by the page; only their tests remain.
- **image-resizer**: config bar (ModeSelector + DimensionInputs + FormatSelector) and drop zone/file cards/results all inline. Pills use the *filled* style (active = solid primary bg + white text) — different from converter's outline style. **JS hover handlers in 4 components** (ModeSelector ×2, FormatSelector, DimensionInputs ×2, ResultGrid).
- **icon-generator**: single-file flow; inline drop zone (JS hover), inline outline-primary button for favicon download (JS hover), SizeGrid cards (JS hover). No pills.

**Bug (confirmed) — invisible cursor on home page**: `ToolCard` (HomePage.tsx:15) and the hero CTA (:155) carry `.cursor-target`, and `.cursor-target { cursor: none }` (index.css:669). HomePage never mounts `TargetCursor` (only the three tool pages do), so over the tool cards and hero CTA the OS cursor is hidden with no replacement → invisible cursor. Root cause: cursor-hiding lives in a CSS class instead of being owned by the mounted component (which already sets `document.body.style.cursor = 'none'`).

### 1.4 ReactBits inventory (already installed)
`Balatro` (WebGL pixel-art, rAF, no reduced-motion check), `MoltenMetal` (WebGL, rAF, no check), `Topography` (WebGL, rAF, no check), `StrokeText` (SVG draw-on, **has** reduced-motion check), `DepthCarousel` (3D GSAP carousel, **has** check), `ElasticSlider` (motion/react springs, **no** check), `TargetCursor` (GSAP cursor: continuous spin + corner-highlight ticker, **no** reduced-motion check). GSAP 3.15, motion 13.1, lucide-react (the established icon family — keep, per design-taste §3.C "already depends on it").

## 2. Shared Component Opportunities

### 2.1 Pill / segment control — 4 implementations, extract now
| # | Implementation | Style | Location |
|---|---|---|---|
| 1 | Converter format pills | outline (1px/2px primary border, tinted bg) + disabled AVIF + `title` hint | `image-converter/index.tsx:203-246` |
| 2 | Resizer mode pills | filled (solid primary) + per-pill info button | `ModeSelector.tsx:79-113` |
| 3 | Resizer format pills | filled | `FormatSelector.tsx:39-70` |
| 4 | Resizer dimension presets | chip (outline, mono) | `DimensionInputs.tsx:124-149` |

**Extraction spec** — new `src/components/ui/Pill.tsx` (+ optional `PillGroup` container) with:
- Props: `selected`, `disabled`, `hint?` (reuse Tooltip), `children`, `onSelect`, `size?`, `variant: 'outline' | 'filled' | 'chip'`.
- Semantics: `<button type="button" aria-pressed={selected}>` (or radiogroup semantics via `role="radiogroup"` + `aria-checked` on a group with a single-on behavior — mode/format are radio-like).
- Styling: pill = `radius-full`, active outline = `2px solid var(--color-primary)` + `rgba(168,85,247,0.15)` bg; active filled = `var(--color-primary)` bg + `#fff`; hover = primary border/color via **CSS :hover** (kills all 14 JS hover handlers below); disabled = 0.5 opacity + not-allowed; focus-visible ring.
- Rationale: 4 near-identical implementations with 3 visual dialects — one component removes the dialect drift and the JS-hover duplication. Converter keeps outline, resizer modes/formats keep filled; dialects become a `variant` prop.

### 2.2 Other duplicated patterns
- **Drop zones (3 copies)**: converter's class-based `DropZone.tsx` (keyboard support, skipped counter, dragging class) vs. resizer inline zone (JS dragOver state) vs. icon-generator inline zone (JS hover). Extract converter's into `src/components/ui/DropZone.tsx`; resizer/icon-generator consume it. Keep `multiple` + `accept` props.
- **Download plumbing (3 hand-rolled copies)**: icon-generator (×3: zip, favicon, single), resizer (×2: zip, single) each repeat `createObjectURL → anchor → click → revokeObjectURL`. Extract `downloadBlob(blob, filename)` util (or reuse converter's `DownloadButton`). The inline outline-primary favicon button (icon-generator:203-226) becomes the new `.btn--outline` variant.
- **File cards (2 dialects)**: converter `FileList` (class-based, Badge status, thumb) vs. resizer inline rows (status glyphs, no thumb). A shared `FileList` with `statusLabels` prop was already anticipated in the image-resizer exploration (§2.2). Medium priority — resizer rows are visually simpler; unify styling at minimum.
- **Field labels**: the `fontSize fs-sm / color text-dimmed / fontWeight 600` label pattern repeats ~15× inline → `.field-label` class.
- **Result grids (3 dialects)**: converter carousel/single-img, resizer `ResultGrid`, icon `SizeGrid`. The three genuinely differ (3D carousel vs. responsive grid vs. pixel-size grid) — **do not force one component**; standardize the card chrome instead.

### 2.3 Dead code
- **Dead CSS**: `.converter-page`, `.converter-page__sidebar`, `.converter-page__main` (no usages — orphaned by the inline rewrite).
- **Unused classes, no styles needed**: `.app-shell` (wrapper, fine as-is), `.tool-shell__content` (fine).
- **Orphaned components** (still tested, never rendered): `OutputPreview.tsx`, `ConversionOptions.tsx`, `BackgroundColorDialog.tsx`. Deleting them is a functional-adjacent cleanup — flag for proposal; safest is leave + delete only their dead CSS, or archive with tests.

## 3. Tool Page Redesign Opportunities

### 3.1 Making tool pages feel like home — opinionated: **NO WebGL on tool pages**
The home hero's wow comes from Balatro/MoltenMetal/Topography — but those are rAF WebGL loops with **no reduced-motion handling**, and tool pages are the exact surfaces where the user is doing long canvas work. Per find-animation-opportunities Gate: a tool page is a tens-100×/day surface; perpetual background motion fails the frequency tier. Rejected alternatives and why:
- WebGL ambient background per tool — **reject**: GPU contention with image processing, battery, no reduced-motion path, three more rAF loops.
- Instead: a **static CSS atmosphere** in the ToolShell header area — layered `radial-gradient` (primary at low alpha → transparent, mirroring `.hero__overlay`) + a 1px accent glow line under the header, at `pointer-events: none`. This is the "hero-adjacent" feel without the cost.
- **ToolShell header upgrade** (highest-leverage single change): render `tool.icon` in a tinted rounded square + gradient `tool.name` (reuse the `.step-card__number`/`.hero__headline span` gradient recipe) + `tool.description` as subtext + plan badge. Today the header is a bare H1. This directly answers "tool pages match home page quality" with one component and zero functional risk.
- **Shared `.tool-page` container class**: max-width 1100, consistent padding, `margin-top` accounting for the floating navbar (already handled by `.tool-shell`), replacing the three inline `maxWidth 960/auto/padding` wrappers.

### 3.2 Page transitions — View Transitions API (react-router v7)
- react-router-dom **7.18 already supports** `<Link viewTransition>` and `useNavigate({ viewTransition: true })` (or the global `v7_startTransition`/future flag for route-level). Recommended: enable the router's view-transition future flag, add a short crossfade in CSS (`::view-transition-old(root)`/`::view-transition-new(root)`, 150–250ms, `ease-out`), and respect reduced motion (VT runs a still/no-op crossfade under `prefers-reduced-motion` via a media-gated override).
- Browser support mid-2026: Chrome/Edge ✅, Safari 18.2+ ✅, Firefox 141+ ✅; unsupported browsers fall back to the current instant swap (graceful).
- **Fix the Suspense fallback** regardless: replace bare `<Spinner />` with a centered `.tool-page`-shaped skeleton block (design-taste §4.5 "skeletal loaders matching final layout") to kill the CLS jump.
- Alternative considered: `AnimatePresence` from `motion` (installed) with keyed routes — works, but adds a re-render wrapper around the router and is strictly more code than VT for a crossfade. VT wins on cost.

### 3.3 TargetCursor — mount ONCE, at AppShell level
- Today: 3 copies (`<TargetCursor />` in each tool page), home page gets the class without the component (the invisible-cursor bug). The component already handles `position: fixed` under transformed ancestors via containing-block compensation — mounting it in `AppShell` (outside route content) is safe and removes the duplication.
- **Fix the fragility at the root**: delete `cursor: none` from `.cursor-target` (index.css:669) and `.drop-zone` (index.css:529). The mounted component already hides the OS cursor via `body.style.cursor`; the class should remain **only as a marker** for the corner-highlight target selector. Consequence: if TargetCursor ever fails to mount, the default cursor returns (fail-safe) instead of going invisible.
- **Gate the motion**: kill the continuous 360° spin under `prefers-reduced-motion` (vestibular risk; the global CSS kill-switch does not reach GSAP), and keep the corner-snap highlight as the reduced-motion fallback. The spin is also the most "AI-default" element on the site (design-taste §9.A warns custom cursors are accessibility/perf-hostile by default) — preserving the cursor is fine (signature), but the perpetual spin should go or be gated.
- `@media (hover: hover) and (pointer: fine)` gating: already effectively done via the component's mobile detection; keep.

## 4. Navbar Improvements

Current state is close to the design-skill target (floating glass pill, ≤62px, 2 links, single line) — **do not restructure**. The blur/transparency must stay (explicit user constraint). Micro-interactions, all gated by the animation skill's frequency tier (navbar = tens×/day → near-imperceptible only):

1. **Scroll-aware elevation (recommended)**: add a soft shadow + slightly stronger blur when the page is scrolled. Implement with Motion `useScroll()` → `box-shadow`/`background` opacity (design-taste §5.D bans raw `window.addEventListener('scroll')`). Subtle, <150ms. Also serves as a scroll-progress cue without a progress bar.
2. **Animated active-route indicator (recommended)**: `.header-link--active` currently flips background instantly. A 150–200ms CSS-only transition on the background/border is enough — no shared-layout animation needed for two links (motion `layoutId` is overkill here and adds measurement cost for a high-frequency interaction).
3. **Tool name breadcrumb (recommended, zero motion)**: when on `/tools/:id`, render the current tool name as a small dimmed segment in the navbar (e.g. after Tools, or as a centered caption). Answers "Where am I?" (apple-design wayfinding) and gives the navbar a reason to exist on tool pages. Data already available via `useParams` + `getTool()`.
4. **Reduced-transparency fallback (recommended)**: `@media (prefers-reduced-transparency: reduce) { .site-header__inner { background: var(--bg-card); backdrop-filter: none; } }` — the glass surface currently has no solid fallback (apple-design §14).
5. **Rejected**: hamburger menu (2 links), growing/shrinking on scroll (gimmick at this frequency), progress bars in the navbar (duplicates the existing per-conversion progress), animated brand mark.
6. **Theme toggle**: the button is a no-op (no light tokens). Audit says remove; "no functional changes" says keep. Options for the proposal: (a) remove button + strip ThemeProvider + update `ThemeProvider.test.tsx` (a removal, needs explicit user sign-off), or (b) implement a real light token set (bigger scope). Recommendation: **remove the toggle now** (it misleads users into a light mode that doesn't exist), keep the provider as a stub that always yields dark, and update the test. Flag for user confirmation since it touches the "no functional changes" rule.

## 5. Design System Consolidation

### 5.1 Hardcoded colors to move to tokens
| Value | Occurrences (non-exhaustive) | Token |
|---|---|---|
| `#a855f7` (incl. `var(--color-primary, #a855f7)` fallbacks) | 25+ across all tool components | `var(--color-primary)` — drop fallbacks |
| `#1b1722` (bg fallbacks) | ~15 | `var(--bg-card)` — drop fallbacks |
| `#2f293a` (border fallbacks) | ~25 | `var(--border-subtle)` — drop fallbacks |
| `#373044` (hover fallback) | ~6 | `var(--bg-hover)` — drop fallbacks |
| `#a1a1aa` (dimmed fallback) | ~25 | `var(--text-dimmed)` — drop fallbacks |
| `#fff` (text fallback / on-accent) | ~15 | `var(--text-primary)` / `--text-on-accent` |
| `#f87171` (danger) | 8+ (resizer error, file errors, abort) | `var(--color-danger)` |
| `#4ade80` (success) | 1 (resizer ✓) | `var(--color-success)` |
| `#9333ea` (primary hover-dark) | 2 (hero CTA, `.btn--primary:hover`) | new `--color-primary-strong` |
| `rgba(168,85,247,0.15)` (active pill tint) | 2+ | new `--color-primary-tint` (used by Pill outline variant) |
| `rgba(168,85,247,0.3)` (glow) | 1 | `--shadow-glow` (exists) |
| `#c084fc` / `#e9d5ff` (gradient stops) | hero headline, step numbers | `--gradient-accent` token or leave (deliberate stops) |
| `#b497cf` (accent fallbacks) | ~8 (warnings, upscaled notes, examples) | resolve via §5.3 collision fix |

Note: the `var(--x, #hex)` fallback pattern exists because components were written defensively; tokens now always resolve, so fallbacks are dead weight AND drift risk (e.g. `--color-accent` fallback masks the collision). Removing fallbacks is a mechanical, low-risk sweep — but must ship with the token fixes so nothing regresses.

### 5.2 CSS classes that exist but have no styles (defects)
| Class | Used by | Impact |
|---|---|---|
| `.tooltip`, `.tooltip__target`, `.tooltip__bubble` | `ui/Tooltip.tsx` (AVIF hints) | **Bubble never hides — hint text renders inline permanently** (no positioning, no show/hide). Needs: `.tooltip { position: relative }`, bubble absolutely positioned, `display: none` → shown on `:hover`/`:focus-within` (gate `@media (hover: hover)`), plus `prefers-reduced-motion`-safe transition. |
| `.select__listbox`, `.select__option`, `.select__option--selected` | `ui/Select.tsx` | Listbox renders as bare `<ul>` — no panel surface, no positioning, no hover/selected styles. Needs: `.select { position: relative }`, listbox absolute + `bg-elevated` + border + radius + z-index, option hover/selected + disabled, focus management stays in JS. |
| `.file-list__empty` | `FileList.tsx:28` | Unstyled `<p>`. Needs: dimmed, centered, dashed-tint empty state (design-taste §4.5 empty states). |
| `.slider`, `.slider__label` | `ui/Slider.tsx` | Container has no flex/column layout (renders fine by block default, but no gap control). Minor. |
| `.step-card__icon` | `HomePage.tsx:183` | Rule missing — the How-it-works icons never get the primary accent the class implies (number has gradient, icon has none). One line. |
| `.drop-zone__icon`, `.drop-zone__skipped`, `.drop-zone__input` | `DropZone.tsx` | No styles (input hidden via inline `display:none`; icon/skipped unstyled). Fold into the shared DropZone extraction. |
| `.select__trigger` (partial) | `ui/Select.tsx` | Styled, but no `:focus-visible` ring and no chevron affordance. |

### 5.3 Token fixes (preconditions for everything above)
1. **`--color-accent` collision** (themes.css:17 vs :75): delete the line-75 redefinition (and the whole "Backward compat" alias block can stay — but it must not redefine semantic names). Decide the intent: `--color-accent` = muted lavender `#b497cf` (informational/warning text) and keep `--color-primary` as the action purple. If any consumer meant `--color-accent` as "accent = primary", grep `var(--color-accent` (≈10 uses: metadata warnings, upscaled notes, JPEG fit note, mono examples) and confirm lavender is right for all of them.
2. **`--bg-elevated` = `--bg-card`** (themes.css:11-12): give `--bg-elevated` a distinct lighter value (e.g. `#1f1a28`) so cards and elevated surfaces stop being indistinguishable (they are used interchangeably today — file cards, dialog, pills, sidebar all use elevated).
3. **`--border-primary` = `--border-secondary` = `--border-subtle`**: collapse to one token (or differentiate deliberately); three names for one value is the kind of drift that produced the accent bug.
4. **Monospace font**: add JetBrains Mono to the Google Fonts import (400/500) or drop the family and use system mono deliberately. Match the display/body pairing the design skills want (sans + mono is a legit pairing; currently the mono is phantom).
5. `--text-secondary: #f5f5f5` vs `--text-primary: #fff` vs `--text-muted: #aaa` vs `--text-dimmed: #a1a1aa` — four text tokens with fuzzy boundaries; audit usage and collapse to 3 (primary / secondary / dimmed).

### 5.4 New CSS classes needed
`.btn--outline` (transparent + primary border + primary text; replaces icon-generator's hand-rolled favicon button + its JS hover), `.pill`/`.pill-group` (+ `--selected`, `--disabled`, `--variant`), `.tool-page` (page container), `.field-label`, `.tool-shell__icon`, `.tool-shell__gradient-title` (or reuse existing gradient recipe), `.empty-state`, `.navbar-scrolled` (or driven by a motion value), `.header-link__toolname` (breadcrumb), tooltip/select-dropdown styles (§5.2), global `:focus-visible` ring token (`--ring`), `.skeleton-tool-page` (Suspense fallback).

## 6. Interaction & Animation

### 6.1 JS hover handlers → CSS `:hover` (catalog, 18 instances / 6 files)
All are pure hover color/border swaps — every one is a CSS `:hover` replacement:
- `ResultGrid.tsx:103,107` (download button)
- `ModeSelector.tsx:98,104` (mode pills) + `133,136` (info buttons)
- `FormatSelector.tsx:56,62` (format pills)
- `DimensionInputs.tsx:105,109` (swap button) + `139,143` (preset chips)
- `icon-generator/index.tsx:100,103` (drop zone border) + `216,220` (favicon button)
- `SizeGrid.tsx:74,78` (download button)

These inline handlers are the top mechanical cleanup: they re-render nothing (good) but duplicate ~80 lines of identical JS that CSS owns. **Also add the missing `:active` press states** (`transform: scale(0.97)` @100–160ms, find-animation-opportunities feedback-gap) — no interactive element in the codebase currently has press feedback (`.btn` included).

### 6.2 Focus rings — missing almost everywhere
Only `.btn:focus-visible` exists. `DimensionInputs` sets `outline: none` explicitly (a11y defect). Catalog of elements without focus-visible: pill buttons (converter/resizer), swatches, preset chips, mode info buttons, `file-card__remove`, select trigger, tooltip targets, drop zone (tabIndex 0), nav links, theme toggle, SizeGrid/ResultGrid download buttons. Fix: global `:focus-visible { outline: 2px solid var(--color-primary); outline-offset: 2px }` (or `--ring` token) + delete the `outline: none` in DimensionInputs (replace with a visible focus style, e.g. border-color primary, which it already does onFocus — but that's JS again; move to `:focus`/`:focus-visible` CSS).

### 6.3 Animation opportunities (gated — short list, by leverage)
Per find-animation-opportunities: tool pages are tens-100×/day surfaces → eligible only for occasional/rare moments, ≤300ms, `transform`/`opacity` only, always with reduced-motion fallback:

| # | Where | Purpose | Frequency | Suggested motion |
|---|---|---|---|---|
| 1 | File card entry (converter FileList + resizer rows) | Preventing jarring change | Occasional (adding files) | CSS transition/animation: `opacity 0→1, translateY(8px)→0`, 30–80ms stagger via `animation-delay: calc(var(--i) * 40ms)`, ease-out |
| 2 | Result grid / carousel appearance | Preventing jarring change | Occasional | Same stagger recipe (150–250ms total, never blocks interaction) |
| 3 | Mode switch (resizer config change resets results) | State indication | Occasional | 150ms fade/scale on the config bar keyed by `config.mode` (CSS transition on a keyed element) |
| 4 | Page transition (VT crossfade) | Spatial consistency | Every nav — near-imperceptible only | 150–250ms crossfade, ease-out, no slide; reduced-motion → still/instant |
| 5 | DropZone drag-over state | Feedback | Occasional | Existing border/bg transition is fine (150ms); no change needed |
| 6 | Button/pill `:active` scale | Feedback | Tens/day | `transform: scale(0.97)`, 100–160ms (per §6.1) |

**Rejected (recorded per the skill's required format)**: WebGL ambient backgrounds on tool pages (frequency + GPU contention), navbar scroll growth, animated brand mark, infinite cursor spin (vestibular + AI-default), hero bounce under reduced motion, progress-bar flourish (already animates width 150ms linear).

### 6.4 Reduced-motion gaps (catalog)
- `TargetCursor` — infinite spin + GSAP ticker, **no check** (the biggest one; global CSS kill-switch doesn't reach GSAP).
- `Balatro`, `MoltenMetal`, `Topography` — rAF loops, **no check** (home hero; should at least freeze/fade on reduce; gate or pause).
- `ElasticSlider` — spring physics, **no check**.
- `StrokeText` ✅, `DepthCarousel` ✅ (JS checks exist).
- `html { scroll-behavior: smooth }` — not gated; add `@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto } }`.
- Navbar blur — add `prefers-reduced-transparency` fallback (§4.4).

## 7. Fixes Catalog (one-liners / quick wins)

1. **Button `lg` size union**: `ui/Button.tsx` type is `'sm' | 'md'` but CSS defines `.btn--lg` (index.css:391) — add `'lg'`. Converter's oversized Convert button currently fakes it with inline padding; switch to `size="lg"`.
2. **Remove the broken light-mode toggle** (needs user sign-off — touches "no functional changes"): no `[data-theme="light"]` tokens exist; button + localStorage are a no-op. Options: remove button + stub provider + update `ThemeProvider.test.tsx`, or implement light tokens (bigger scope — do not sneak in).
3. **`--color-accent` override** (themes.css:75) — delete; decide lavender vs primary per §5.3.1.
4. **`--bg-elevated` = `--bg-card`** (themes.css:11-12) — differentiate.
5. **Monospace font** — add JetBrains Mono to the Google Fonts import (or drop).
6. **`scroll-margin-top`** — `html { scroll-padding-top: calc(var(--sp-8) + var(--sp-4)) }` (or `#tools { scroll-margin-top: … }`) so the hero CTA anchor lands below the floating navbar.
7. **Tooltip CSS** — hide/show bubble (currently permanently visible inline text).
8. **Select dropdown CSS** — listbox panel surface + states.
9. **`.file-list__empty`** styling.
10. **`.step-card__icon`** color rule (one line).
11. **`.cursor-target`/`.drop-zone` `cursor: none` removal** + mount TargetCursor once in AppShell (fixes invisible-cursor bug, fail-safe).
12. **`.btn:active` press feedback** + pill `:active` (none today).
13. **Global `:focus-visible`** + remove DimensionInputs `outline: none`.
14. **Delete dead CSS** `.converter-page*` (3 rules) and decide on orphaned components (`OutputPreview`, `ConversionOptions`, `BackgroundColorDialog`).
15. **Suspense fallback** → skeleton block (kills CLS on first tool nav).

## 8. Risk Assessment

| Change | Blast radius / risk | Mitigation |
|---|---|---|
| **Pill extraction → `ui/Pill`** | Tool pages' tests query by **accessible name** (`getByRole('button', { name: 'JPEG' })`), not class — extraction is test-safe if button roles + labels survive. Resizer components have no component tests (only `useResizer.test.ts`). | Preserve labels/roles; keep `disabled` + `title` semantics for AVIF; run full suite after extraction. |
| **JS hover → CSS :hover** | Zero functional surface (same states), but `:hover` doesn't fire on touch — the JS handlers had the same gap (they listen to mouse events only), so no regression. | Use `@media (hover: hover)` for any purely decorative hover; keep pointer-driven drag logic in JS. |
| **Token changes** (`--color-accent`, `--bg-elevated`, border collapse, fallback removal) | `--color-accent` redefinition changes ~10 rendered texts from purple → lavender (intended); `--bg-elevated` differentiation changes surface contrast site-wide (intended but visible); fallback removal can expose previously-masked token bugs. | Land token fixes BEFORE the fallback sweep; screenshot-compare home + all 3 tools before/after; run tests. |
| **TargetCursor moved to AppShell + cursor CSS removal** | Mount point change is behavior-preserving (containing-block compensation already handles it). Removing `cursor: none` makes failure fail-safe. Home page gains the custom cursor (new, desired). | No cursor tests exist; visual QA on home + one tool; keep `mix-blend-mode: difference`. |
| **View Transitions** | Unsupported browsers (pre-2026 Firefox/Safari) no-op gracefully. Crossfade animates the whole root including the fixed navbar — must scope `::view-transition-old/new(root)` to a mild opacity fade to avoid navbar strobing. | Fade-only (no slide); media-gated under reduced motion; verify in FF/Chrome/Safari. |
| **Theme toggle removal** | Breaks `ThemeProvider.test.tsx` (asserts toggle + persistence) and touches "no functional changes". | Explicit user decision; update tests with the change. |
| **Dead CSS / orphan component removal** | Orphan components still have tests (`OutputPreview.test.tsx` etc.) — removing them breaks the suite. | Conservative: delete dead CSS only; leave orphaned components (or archive with their tests in a separate commit). |
| **Reduced-motion gating of GSAP/WebGL** | Pausing WebGL backgrounds on `reduce` is a behavior change on home — but it is the correct, expected one (accessibility). | Gate, don't remove; keep a static gradient fallback visible. |

**Overall blast radius**: moderate-but-contained. All hot paths (batch conversion, resize pipeline, icon generation, zip) are untouched — this pass is components/CSS only. The three riskiest items are the token fixes (visible site-wide shift), the toggle removal (test + scope), and the Suspense/transition changes (router-level).

## 9. Recommendation

Order of attack (each independently shippable, roughly descending leverage per unit of risk):

1. **Fixes catalog first** (10–15 one-liners) — they are the audit's "quick wins" and several are preconditions: token collision, `--bg-elevated`, mono font, scroll-padding, tooltip CSS, select dropdown CSS, `:focus-visible`, `:active` feedback, `btn--lg`, `.step-card__icon`, dead CSS.
2. **Component consolidation**: `ui/Pill` (with the §2.1 spec) + CSS-hover sweep (18 JS handlers) + shared DropZone + `downloadBlob`/outline-button — this is the biggest quality jump: it unifies the three visual dialects and kills the JS-hover duplication in one move.
3. **ToolShell header upgrade + `.tool-page` container + static gradient atmosphere** — the "tools feel like home" headline change, zero functional risk.
4. **Navbar**: breadcrumb + scroll-aware shadow + active-link transition + reduced-transparency fallback. Keep the pill and blur exactly as-is otherwise.
5. **TargetCursor**: mount in AppShell once, drop the CSS `cursor: none`, gate the spin under reduced motion (fixes the invisible-cursor bug as a side effect).
6. **View Transitions crossfade + skeleton Suspense fallback** (router-level; do last, test in 3 browsers).

Deliberately NOT in scope: WebGL backgrounds on tool pages, light-mode implementation, component refactors of `useConverter`/`useResizer`/`useIconGenerator`, copy changes, any behavioral change to batch processing.

## 10. Ready for Proposal

**Yes.** The change is well-bounded (design-only, components/CSS, no core logic), the blast radius is mapped, and the quick-win list gives the proposal a concrete, verifiable shape. Two decisions the orchestrator should surface to the user in the proposal:
1. **Theme toggle**: remove (with test update) vs. implement real light tokens — the audit says remove; the "no functional changes" constraint conflicts. Default recommendation: remove now, light mode later.
2. **Orphaned components** (`OutputPreview`, `ConversionOptions`, `BackgroundColorDialog`): delete with tests, or leave for a later cleanup.
