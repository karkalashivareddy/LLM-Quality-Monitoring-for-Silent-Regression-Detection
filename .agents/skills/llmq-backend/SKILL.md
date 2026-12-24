---
name: llmq-backend
description: Implement and verify LLMQ Spring Boot APIs, MongoDB persistence, project authorization, evaluation execution and statistical decisions.
---

# LLMQ backend

Read the relevant source and docs/radar-atlas/QUALITY-GATES.md. Trace the request from controller through service, repository and response.

1. Write a failing regression test for the specific defect or new behavior.
2. Enforce membership and resource ownership before mutations or async side effects.
3. Preserve immutable execution evidence and use canonical serialized hashes.
4. Validate paired inputs, finite numbers, metric directions and policy bounds.
5. Check statistical results against independent known answers and edge cases.
6. Run targeted Maven tests, then the full verify gate with a disposable MongoDB replica set when available.
7. Record actual outcomes and limitations. Never call live model providers in tests.

Use scoped repositories where practical, bounded resources and clear terminal job states. Do not hide failures behind default scores or PASS verdicts.
