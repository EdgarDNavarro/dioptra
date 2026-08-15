# Tasks: UI Polish

## Review Workload Forecast
- Estimated changed lines: ~800–1200
- 400-line budget risk: High
- 800-line budget risk: Medium
- Chained PRs recommended: No (single cohesive design change, no functional risk)
- Decision needed before apply: No (within project 800 budget, size:exception acceptable for design-only)

## Phase 1: Token Fixes + Quick Wins
- [ ] T1.1 themes.css — fix --color-accent, --bg-elevated, add JetBrains Mono @import
- [ ] T1.2 index.css — scroll-padding-top, .file-list__empty, .step-card__icon
- [ ] T1.3 Button.tsx — add 'lg' to ButtonSize, :active press to .btn
- [ ] T1.4 HomePage.tsx — hero CTA #9333ea → var(--color-primary)
- [ ] T1.5 AppShell.tsx — footer margin, remove .app-shell
- [ ] T1.6 image-converter/index.tsx — ElasticSlider margins, move PRESET_BACKGROUNDS

## Phase 2: Orphan Removal
- [ ] T2.1 Delete OutputPreview + test
- [ ] T2.2 Delete ConversionOptions + test
- [ ] T2.3 Delete BackgroundColorDialog + test
- [ ] T2.4 Delete .converter-page* dead CSS
- [ ] T2.5 Remove ThemeProvider toggle from AppShell + update test

## Phase 3: Pill Component
- [ ] T3.1 Create ui/Pill.tsx
- [ ] T3.2 Add .pill CSS to index.css
- [ ] T3.3 Replace converter format pills
- [ ] T3.4 Replace resizer mode pills
- [ ] T3.5 Replace resizer format pills
- [ ] T3.6 Replace dimension presets with Pill chip
- [ ] T3.7 Update ui.test.tsx

## Phase 4: DropZone + ToolShell
- [ ] T4.1 DropZone singleFile + accept props
- [ ] T4.2 Replace icon-generator inline zone
- [ ] T4.3 Replace image-resizer inline zone
- [ ] T4.4 ToolShell hero header
- [ ] T4.5 .tool-shell__hero CSS

## Phase 5: TargetCursor + Navbar
- [ ] T5.1 Move TargetCursor to AppShell
- [ ] T5.2 Reduced-motion gate
- [ ] T5.3 Remove .cursor-target from HomePage
- [ ] T5.4 Remove TargetCursor from tool pages
- [ ] T5.5 Scroll-aware navbar shadow
- [ ] T5.6 Breadcrumb in navbar

## Phase 6: Broken CSS + Transitions
- [ ] T6.1 .tooltip* CSS
- [ ] T6.2 .select__listbox CSS
- [ ] T6.3 View Transitions in router
- [ ] T6.4 Skeleton fallback
