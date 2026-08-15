# UI Foundations Specification

## Purpose

Design-system polish for Dioptra: a shared set of tokens, components, and interaction states that make the tool pages feel like the same product as the home page. Zero functional changes — visual and interaction improvements only. All effects are gated by `prefers-reduced-motion` where motion is involved.

## Requirements

### Requirement: Design Tokens

The system MUST resolve `--color-accent` to a distinct muted lavender (`#b497cf`), MUST NOT alias it to `--color-primary`, and MUST keep `--bg-elevated` visually distinct from `--bg-card`. The monospace font declared by `--font-mono` MUST actually be loaded. The `ButtonSize` type MUST include the `'lg'` size, and stale/overridden token assignments MUST be cleaned up.

#### Scenario: Accent token is lavender, not purple

- GIVEN the site renders
- WHEN a resolved `--color-accent` value is inspected
- THEN it equals `#b497cf` (muted lavender) and is not redefined to `--color-primary`.

#### Scenario: Elevated background distinct from card

- GIVEN the site renders
- WHEN `--bg-elevated` is compared to `--bg-card`
- THEN `--bg-elevated` is slightly lighter and visually distinguishable.

#### Scenario: Monospace font loads

- GIVEN monospace text renders
- WHEN the computed `font-family` is inspected
- THEN a monospace font face is actually loaded, not merely declared in `--font-mono`.

#### Scenario: Large button size exists

- GIVEN the `ButtonSize` type
- WHEN it is consumed with `'lg'`
- THEN a large-sized button renders at the large dimensions.

### Requirement: Shared Pill Component

The system MUST provide a single shared `ui/Pill` component with `outline | filled | chip` variants, and all tool-page format/mode controls MUST consume it. Hover, focus, and press feedback MUST be driven by CSS pseudo-classes, not JS handlers.

#### Scenario: Single component replaces duplicates

- GIVEN any tool page renders format or mode controls
- WHEN the rendered DOM is inspected
- THEN all such controls use the same shared `ui/Pill` component (no per-tool duplicates remain).

#### Scenario: Hover is CSS-driven

- GIVEN a pill button is hovered
- WHEN the hover effect renders
- THEN it is driven by the CSS `:hover` pseudo-class, with no `mouseenter`/`mouseleave` JS handlers.

#### Scenario: Keyboard focus ring

- GIVEN a pill button receives keyboard focus
- WHEN it is focused
- THEN a visible focus ring appears.

#### Scenario: Press feedback

- GIVEN a pill button is pressed
- WHEN the `:active` state applies
- THEN it shows press feedback (scale 0.97).

#### Scenario: Disabled state

- GIVEN a pill is disabled
- WHEN it renders
- THEN it appears visually dimmed and is not clickable.

#### Scenario: Selected state

- GIVEN a pill is selected
- WHEN it renders
- THEN it appears filled with the primary color.

### Requirement: Shared DropZone, downloadBlob, and field-label

The system MUST provide a shared `ui/DropZone` component, a `downloadBlob` utility, and a `.field-label` style so duplicated upload/copy areas and form labels across tools are unified.

#### Scenario: DropZone is shared

- GIVEN any tool renders a drop-accepting area
- WHEN the area is inspected
- THEN it uses the shared `ui/DropZone` component.

#### Scenario: downloadBlob utility

- GIVEN any code triggers a client-side download
- WHEN the download is initiated
- THEN it goes through the shared `downloadBlob` utility.

### Requirement: ToolShell Header

The system MUST render every tool page header with the tool icon in a tinted square, a gradient title, and the tool description. The `metadataWarning` rendering MUST be preserved.

#### Scenario: Header treatment matches home

- GIVEN any tool page renders
- WHEN the header is inspected
- THEN it shows the tool icon in a tinted square and a gradient title.

#### Scenario: Description shown

- GIVEN a tool page renders
- WHEN the header is inspected
- THEN it includes the tool description.

#### Scenario: Metadata warning preserved

- GIVEN a tool has a `metadataWarning`
- WHEN the header renders
- THEN the warning appears (existing behavior, unchanged).

### Requirement: Navbar Micro-interactions

The navbar MUST show a scroll-aware shadow, an active-route transition, and a tool breadcrumb. It MUST fall back to reduced transparency when background-blur is unsupported.

#### Scenario: Scroll-aware shadow

- GIVEN the user scrolls the page
- WHEN the scroll offset exceeds the threshold
- THEN the navbar gains a shadow.

#### Scenario: Active-route transition

- GIVEN the user navigates between routes
- WHEN the active route changes
- THEN the navbar active indicator transitions to the new route.

#### Scenario: Tool breadcrumb

- GIVEN a tool page is open
- WHEN the navbar renders
- THEN a breadcrumb to the tool is shown.

#### Scenario: Reduced-transparency fallback

- GIVEN the environment lacks `backdrop-filter` support
- WHEN the navbar renders
- THEN it falls back to a solid reduced-transparency background.

### Requirement: Page Transitions

The system MUST apply a subtle View Transitions crossfade (150–250ms) between the home and tool pages, with a skeleton Suspense fallback. The crossfade MUST be disabled when `prefers-reduced-motion` is set.

#### Scenario: Crossfade on navigation

- GIVEN the user navigates between home and a tool
- WHEN the transition completes
- THEN a subtle crossfade (150–250ms) occurred.

#### Scenario: Reduced-motion skips crossfade

- GIVEN `prefers-reduced-motion` is set
- WHEN the user navigates
- THEN no crossfade occurs; the transition is instant.

#### Scenario: Skeleton Suspense fallback

- GIVEN a route suspends during navigation
- WHEN the fallback renders
- THEN a skeleton is displayed.

### Requirement: CSS Hover Over JS Hover

Interactive element hover states MUST be driven by the CSS `:hover` pseudo-class, and no JS event handler MUST mutate `element.style` for hover effects.

#### Scenario: CSS-driven hover

- GIVEN any interactive element is hovered
- WHEN the visual change renders
- THEN it is driven by the CSS `:hover` pseudo-class.

#### Scenario: No JS style mutation

- GIVEN any button is hovered
- WHEN handlers execute
- THEN no JS handler manipulates `element.style`.

### Requirement: Accessibility

Every interactive element MUST show a focus ring on keyboard focus and press feedback on `:active`. Anchor-scrolled sections MUST remain visible below the fixed navbar via `scroll-padding-top`.

#### Scenario: Keyboard focus ring

- GIVEN any interactive element receives keyboard focus
- WHEN it is focused
- THEN a visible focus ring appears.

#### Scenario: Press feedback

- GIVEN any clickable element is pressed
- WHEN the `:active` state applies
- THEN it shows press feedback.

#### Scenario: Hash target visibility

- GIVEN an anchor-scrolled section is targeted via `#hash`
- WHEN the browser scrolls to it
- THEN the content is visible below the fixed navbar (`scroll-padding-top`).

### Requirement: Light Mode Toggle Removal

The broken light-mode toggle MUST be removed from the navbar, and the theme provider MUST be a stub that is always dark.

#### Scenario: No theme toggle button

- GIVEN the navbar renders
- WHEN it is inspected
- THEN no theme toggle button exists.

#### Scenario: Theme provider always dark

- GIVEN the `ThemeProvider` runs
- WHEN the theme is queried
- THEN it returns a dark theme only.

### Requirement: Orphaned Components Removal

The orphaned components `OutputPreview`, `ConversionOptions`, and `BackgroundColorDialog` (and their tests) MUST not exist in the codebase.

#### Scenario: Orphans deleted

- GIVEN the codebase is searched
- WHEN `OutputPreview`, `ConversionOptions`, or `BackgroundColorDialog` are looked up
- THEN none of them exist.

### Requirement: Broken CSS Fixes

The tooltip and select dropdown MUST render correctly (absolutely positioned with background and border). `.file-list__empty` and `.step-card__icon` MUST render correctly, and dead `.converter-page*` rules MUST be removed.

#### Scenario: Tooltip renders

- GIVEN a tooltip trigger is hovered
- WHEN the tooltip appears
- THEN it is positioned absolutely near the trigger with a background and border.

#### Scenario: Select dropdown renders

- GIVEN a select dropdown is opened
- WHEN the listbox renders
- THEN it is positioned absolutely with a dark background and border.

#### Scenario: Empty file list

- GIVEN a file list is empty
- WHEN it renders
- THEN `.file-list__empty` displays correctly.

#### Scenario: Step card icon

- GIVEN a step card renders
- WHEN its icon is inspected
- THEN `.step-card__icon` displays correctly.

#### Scenario: Dead converter rules removed

- GIVEN `index.css` is inspected
- WHEN rules are audited
- THEN no dead `.converter-page*` rules remain.

### Requirement: TargetCursor

`TargetCursor` MUST mount exactly once in `AppShell`, not per tool. It MUST drop `cursor:none`, and its animations MUST be disabled when `prefers-reduced-motion` is set.

#### Scenario: Single mount

- GIVEN the app renders
- WHEN `TargetCursor` mounts
- THEN it mounts once in `AppShell`, not per tool.

#### Scenario: Reduced-motion disables spin

- GIVEN `prefers-reduced-motion` is set
- WHEN `TargetCursor` renders
- THEN its animations are disabled (no spin) and the cursor remains visible.

#### Scenario: No cursor hiding

- GIVEN the app renders with `TargetCursor` mounted
- WHEN the cursor is inspected
- THEN `cursor:none` is not applied (the invisible-cursor bug is fixed).