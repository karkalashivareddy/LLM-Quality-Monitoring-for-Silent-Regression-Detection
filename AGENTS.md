# LLMQ implementation guidance

Build the Radar Atlas direction while preserving the existing product workflows. Work in this isolated copy or a dedicated Git worktree. Never push, deploy, rewrite history, access production data or use live provider credentials without explicit authorization.

## Start here

- Read docs/radar-atlas/DESIGN-SPEC.md for visual work and inspect docs/radar-atlas/reference.png.
- Read docs/radar-atlas/IMPLEMENTATION-PLAN.md and the relevant findings in docs/radar-atlas/audit/LLMQ-Technical-Audit.md.
- Read docs/radar-atlas/QUALITY-GATES.md and SCREEN-GUIDE.md for acceptance criteria and screen references.
- Use the local llmq-frontend and llmq-backend skills when their areas are touched.
- Inspect current code and tests before changing behavior. Preserve existing user changes.

## Engineering rules

- Java 21, Spring Boot, MongoDB replica set, React, TypeScript and the existing Vite/Tailwind stack. Follow the lockfiles.
- Authorize project and resource ownership before any side effect. Never expose provider credentials.
- Execute from immutable run snapshots. Treat model output as untrusted text.
- Statistical verdicts require validated paired data, correct multiplicity adjustment and explicit insufficient-evidence handling.
- Keep illustrative demo data clearly labeled. Never invent benchmark results.
- Use semantic controls, visible focus, responsive layouts and reduced-motion support.
- Avoid unrelated refactors, unreviewed scripts, secret files and dependency additions without a concrete need.
- Existing unit and integration tests are evidence only when actually run. Report failures and unavailable checks accurately.

## Workflow

Work continuously through every remaining phase in the implementation plan without stopping for user approval between phases. At each phase boundary, run the relevant gates, fix failures caused by the work, record truthful commands/results/blockers in docs/radar-atlas/PROGRESS.md, make a conventional local commit, and immediately continue. Stop only after all mandatory phases and quality gates pass, or when a genuine external blocker prevents further progress; continue independent work while blocked. Never claim a blocked gate passed.

Keep visual baselines stable until a human reviews the rendered screens. Do not weaken assertions, skip tests or update snapshots just to turn a gate green. Finish with a review of the diff and a report of remaining limitations.
