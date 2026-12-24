---
name: llmq-frontend
description: Implement and verify LLMQ Radar Atlas landing pages, authenticated views, accessible charts, responsive layouts and motion.
---

# LLMQ frontend

Inspect the route and existing component before editing. Read docs/radar-atlas/DESIGN-SPEC.md and view its reference.png. Use the existing React, TypeScript and Tailwind stack.

1. Define shared semantic tokens and reusable primitives before replacing page styles.
2. Keep charts tied to typed data, with explicit units, accessible summaries and no fabricated production values.
3. Implement loading, empty, error, permission and success states for each touched route.
4. Verify keyboard navigation, focus restoration, responsive behavior and reduced motion.
5. Run npm run test:run, npm run build and npm run lint in frontend. Capture browser screenshots for affected routes with Playwright when available.
6. Compare against the reference and approved baselines. Record differences and any blocked checks.

Never paste the reference image as the page background. Use real HTML, SVG and controls. Keep access tokens in memory and clear user-specific caches on session changes.
