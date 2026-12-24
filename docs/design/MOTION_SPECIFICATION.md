# Motion Specification

## Purpose

Motion confirms user actions and helps readers follow data changes. It does not decorate every section or imply that a real regression occurred.

| Interaction | Target | Allowed properties |
|---|---:|---|
| Button pressed/hover/focus | 120–180 ms | color, transform, outline |
| Navigation hover/active | 140–180 ms | color, background, indicator opacity |
| Drawer open/close | 180–240 ms | transform, opacity |
| Dialog open/close | 180–240 ms | transform, opacity |
| Chart data update | 200–350 ms when useful | opacity and series geometry handled by chart library |
| Hero explanation | one short, user-independent reveal | opacity/transform only; no repeated animation |

## Reduced motion

When `prefers-reduced-motion: reduce` is active, remove nonessential entrance and chart interpolation, and use immediate state changes. Drawers and dialogs must still clearly open and close. Focus and pressed states remain visible without animation.

## Quality checks

- Do not animate width, height, padding, margin or grid placement.
- Do not animate statistical verdicts ahead of their evidence.
- No continuous particles, parallax, scroll hijacking or decorative bounce.
- Confirm no focus loss, clipping, jitter or content shift at 360 px, 768 px and 1440 px.
