# Signal Observatory — Visual Direction

## Product point of view

LLMQ is a quality observatory for paired model evaluations. Its visual language should make an observation trail legible: baseline and candidate, paired change, uncertainty, configured threshold, then a verdict. The interface is for engineers and evaluators who need to inspect evidence, not to watch a decorative AI animation.

## Compact design plan

### Palette

| Name | Hex | Role |
|---|---|---|
| Observatory | `#090E16` | Main application canvas |
| Instrument panel | `#111A26` | Primary surface and navigation |
| Raised panel | `#1A2736` | Popovers, selected rows and elevated surfaces |
| Signal violet | `#9B8CFF` | The single product accent for selection and primary actions |
| Ice | `#F1F5F9` | Main text and high-contrast marks |
| Slate | `#A6B3C3` | Secondary text and supporting labels |

Semantic status colors are reserved for verdict meaning: green for pass/improvement, amber for inconclusive, red for regression/error. Each status also receives an icon and text label. They do not decorate general surfaces.

### Typography

Use the platform system sans stack (`system-ui`, then platform fallbacks) for stable offline rendering. Use one family for headings and body copy. Use tabular numerals for metrics; use a monospace fallback only for opaque IDs and code-like evidence. No remote font request or added font dependency is needed.

### Layout concept

Landing is a left-aligned editorial introduction paired with the Observatory plot on the right. The plot is the memorable element; nearby copy and controls stay quiet. Internal pages use a compact fixed navigation rail and one consistent content column/grid.

```text
Public landing (wide)                 Application shell (wide)
+----------------------------------+  +----------+--------------------------+
| Brand     Product links     Sign in| | Brand/nav | Context / page actions  |
|                                  |  |          +--------------------------+
| Your AI changed.      +--------+ |  |          | Page title + evidence    |
| Did its quality?       | paired | |  |          | filters and real data    |
| concise explanation    | plot   | |  |          |                          |
| [Explore] [See method] +--------+ |  |          |                          |
+----------------------------------+  +----------+--------------------------+

Mobile: brand/menu                    Mobile: menu / title / actions
+----------------------+              +------------------------------+
| headline             |              | page title                   |
| artwork              |              | content (one column)         |
| explanation + actions|              | tables scroll within region  |
+----------------------+              +------------------------------+
```

### Alignment rules

- Use a shared left edge for page title, supporting text and primary content.
- Keep chart plot, axes and legend aligned inside one labeled figure.
- Use an 8 px spacing rhythm, with 4 px for dense controls; larger section gaps use 24, 32 and 48 px.
- Use 12 px radius for grouped surfaces, 8 px for controls, and no radius for plot geometry itself.
- Keep internal sidebar width near 15 rem; content starts at a stable 24 px gutter and caps at a readable width.
- Never shrink data tables until labels become unreadable; scroll the table region on narrow screens.

### Distinctive principles

1. Show evidence before verdict emphasis.
2. Use uncertainty bands, paired links and thresholds as the product's visual vocabulary.
3. Reserve the violet accent for selection and action; do not wash every panel in gradients.
4. Keep the application dark-first with clear layer separation and quiet borders.
5. Label illustrative data where it appears; never style sample data as a live detection.

## Generic-template critique

An initial dark surface with violet accents could read like a generic SaaS dashboard. The revised direction limits violet to active controls, removes ambient gradient cards, and uses paired observations plus uncertainty as the identifying motif. A system font stack is less theatrical than a remote display face, but it prevents font-loading layout shifts and keeps the interface readable offline. The plot, not a card grid or animated background, carries the visual identity.

## Motion principles

- Motion communicates state changes only: drawer entry, dialog open/close, focus, and a user-requested data update.
- Use transform and opacity for transitions. No continuous ambient motion or scroll hijacking.
- Keep control feedback around 120–180 ms and dialogs around 180–240 ms with restrained easing.
- Respect `prefers-reduced-motion`; preserve the final state and remove decorative interpolation.
- Never reveal a statistical verdict before the data supporting it is visible.

## Artwork concept

The Regression Observatory is one plot with two distributions, paired observation connectors, a difference axis, confidence interval and a configured threshold. The sequence reads baseline → candidate → drift → statistical evidence → verdict. It is explanatory artwork when shown on the landing page and must be labeled illustrative; inside product pages the same visual grammar can be populated only from actual API results.
