# Proposal: UI Polish

## Intent

Professionalize Dioptra's visual design without changing functionality: make the three tool pages feel like part of the same product as the home page, fix silently broken design-system tokens and CSS, extract duplicated UI patterns into shared components, and add reduced-motion-gated micro-interactions. Zero functional changes to any tool pipeline.

## Scope

**In**
- Shared components: `ui/Pill` (4 duplicated pill/segment implementations → 1, `outline|filled|chip` variants), shared `ui/DropZone`, `downloadBlob` util, `.field-label`
- ToolShell header upgrade: icon tile + gradient title + description + plan badge; static radial-gradient atmosphere (**no WebGL**)
- Navbar micro-interactions: scroll-aware shadow, active-route transition, tool breadcrumb, reduced-transparency fallback
- View Transitions crossfade (150–250ms) + skeleton Suspense fallback; reduced-motion gated
- CSS `:hover` sweep (18 JS handlers / 6 files), global `:focus-visible` rings, `:active` press (scale 0.97)
- Token fixes: `--color-accent` collision, `--bg-elevated` = `--bg-card`, border collapse, mono font, fallback sweep
- Broken CSS: tooltip, select dropdown, `.file-list__empty`, `.step-card__icon`; dead `.converter-page*` rules
- TargetCursor: mount once in AppShell, drop `cursor:none`, gate spin (fixes invisible-cursor bug)
- Quick wins: `btn--lg` type, scroll-padding-top, slider margins, hero CTA var, footer margin
- Remove broken light-mode toggle (+ stub provider, test update); delete orphaned `OutputPreview`, `ConversionOptions`, `BackgroundColorDialog` + tests (user-approved)

**Out**
- Hero redesign; WebGL on tool pages; light-mode implementation; functional changes; home element removal; navbar restructure

## Capabilities

No `openspec/specs/` exists yet (baseline still missing — same as prior changes).
- **New** — `ui-foundations`: design tokens, shared UI components, ToolShell header, navbar, page transitions, interaction/a11y states, reduced-motion
- **Modified** — None (zero spec-level behavior change)

## Approach

1. Quick wins first (tokens, dead code, broken CSS) — preconditions for later work
2. Shared components (Pill extraction + CSS hover sweep) — biggest quality jump
3. ToolShell header + atmosphere — tools feel premium
4. Navbar polish + page transitions — navigation feel
5. TargetCursor + reduced-motion — fixes invisible-cursor bug

## Delivery

Single PR, est. 800–1200 lines / ~15 files, capped at 800 changed lines. Default 400-line guard: sdd-tasks must forecast chain vs. exception.

## Affected Areas

| Area | Impact | Description |
|------|--------|-------------|
| `src/components/ui/Pill.tsx`, `DropZone.tsx` | New | Extracted shared components |
| `src/components/ToolShell.tsx` | Modified | Header upgrade + atmosphere |
| `src/components/AppShell.tsx` | Modified | TargetCursor mount, breadcrumb, scroll state |
| `src/styles/themes.css` | Modified | Token collision fixes |
| `src/index.css` | Modified | Broken CSS, rings, transitions, dead rules |
| `src/router.tsx` | Modified | VT flag, skeleton fallback |
| `src/tools/*` (6 component files) | Modified | Pill consumption, hover sweep, ToolShell |
| `src/components/ThemeProvider.tsx` | Modified | Stub (always dark) |
| `OutputPreview`, `ConversionOptions`, `BackgroundColorDialog` (+tests) | Removed | Orphaned |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Token shifts visible site-wide (lavender accent, elevated bg) | Med | Tokens first; screenshot-compare before/after |
| Orphan deletion breaks suite | Med | Delete tests in same commit (approved) |
| VT navbar strobe | Low | Fade-only root crossfade, media-gated |
| Pill extraction test regressions | Low | Preserve roles/labels; full suite run |
| 800-line PR vs 400-line default guard | Med | sdd-tasks forecasts; chain if needed |

## Rollback Plan

Per-commit revert by area (tokens → components → shell → router). No hot-path logic touched: batch conversion, resize, icon-gen, ZIP pipelines are untouched by this change. Router VT flag and TargetCursor mount are one-line reverts.

## Dependencies

- react-router-dom v7 (VT support already present); zero new npm packages
- No `openspec/specs/` baseline — bootstrap before sdd-spec

## Success Criteria

- [ ] All three tool pages match home-page header treatment
- [ ] Zero JS hover handlers remain; every interactive element has a focus-visible ring
- [ ] `--color-accent` resolves lavender; `--bg-elevated` distinct; mono font loads
- [ ] Tooltip/select dropdown render correctly; invisible-cursor bug gone
- [ ] Reduced motion: no spin, no crossfade, `scroll-behavior: auto`
- [ ] Full test suite green (incl. updated ThemeProvider test)
