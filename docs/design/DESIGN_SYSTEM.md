# LLMQ Design System

## Foundation tokens

The system uses one dark-first canvas, two raised surfaces, one action accent and semantic status colors. The palette is documented in hex; runtime CSS custom properties use equivalent HSL components because existing chart components consume `hsl(var(--token))`. Hue is numeric and saturation/lightness include percentage units. The old unitless RGB-like triplets were invalid for this use and produced the yellow rendering.

| Token | Value | Use |
|---|---|---|
| `--color-canvas` | `#090E16` | App and page background |
| `--color-surface` | `#111A26` | Cards, sidebar and header |
| `--color-surface-raised` | `#1A2736` | Menus, selected surfaces |
| `--color-text` | `#F1F5F9` | Primary text |
| `--color-text-muted` | `#A6B3C3` | Secondary text |
| `--color-accent` | `#9B8CFF` | Focus, active navigation, primary action |
| `--color-border` | `#2A3747` | Quiet dividers and outlines |
| `--color-success` | `#4ADEA4` | Pass / improvement, always labeled |
| `--color-warning` | `#F5C46A` | Inconclusive, always labeled |
| `--color-danger` | `#FF7B86` | Regression / error, always labeled |

Status foreground/background pairs require contrast verification before the status styles are used for small text. The token values do not alone constitute a WCAG claim.

## Type and spacing

- Font: `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`.
- Display/page title: 32 px / 1.15 line height, weight 650 where supported.
- Section title: 22 px / 1.3, weight 600.
- Card title: 16 px / 1.35, weight 600.
- Body: 15 px / 1.55.
- Supporting: 13 px / 1.45; never use for essential instructions.
- Numeric result: tabular numerals, 24–36 px according to hierarchy.
- Spacing scale: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80 px.
- Radius: 8 px controls, 12 px grouped surfaces, 16 px only for major composed regions.

## Component states

- Interactive controls show hover, pressed, focus-visible, disabled and busy states.
- Focus uses a visible 2 px accent outline with offset; it must not depend on hover.
- Disabled controls reduce contrast only where they remain legible and are not presented as active.
- Loading, empty and error messages reserve layout space to avoid jumps.
- Status always uses an icon or shape and a text label in addition to color.

## Layout and breakpoints

- Desktop shell: 248 px navigation rail, sticky 64 px header, 24–32 px content gutters.
- At 1024 px and below: navigation becomes a keyboard-operable drawer and content loses the rail offset.
- At 768 px and below: single-column page grids and 16 px gutters.
- At 430 px and below: controls wrap, tables scroll inside their region, and chart labels may simplify while retaining an accessible textual summary.
- Main content should avoid full-width stretched text and maintain a readable measure.

## Motion and layering

- Control response: 120–180 ms; dialog: 180–240 ms.
- Animate transform and opacity only; never animate layout dimensions for routine feedback.
- Disable nonessential transitions under reduced motion.
- Z-index layers: base 0, sticky shell 20, popover 30, drawer/backdrop 40/35, dialog 50, toast 60.

## Implementation notes

Use the existing Tailwind v4 theme and shared UI components. Do not add another styling or component dependency. Reconcile any legacy Tailwind v3 config only when a demonstrated build/runtime need exists. Use `frontend/src/index.css` as the global token source and remove unused Vite starter CSS rather than maintaining two competing design systems.
