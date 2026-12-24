# R7 Authenticated Route Matrix

Router source: `frontend/src/App.tsx`. All listed paths are under `ProtectedRoute` and `Layout`. The browser harness authenticated against an isolated test backend, created a temporary project through the UI, then visited every project route pattern at 1440×900 and 390×844. Evidence screenshots use `docs/qa/review-evidence/r7-route-<name>-desktop.png` and `...-mobile.png`.

| Route | Component | Backend/API dependency | Browser evidence and state | Status |
|---|---|---|---|---|
| `/projects` | `pages/projects.tsx` | `GET/POST /projects` | Actual project creation through UI; empty state and created-project result observed. | Route + create verified |
| `/projects/:projectId` | `pages/project.tsx` | Project plus dataset/prompt/model/run summaries | Created project dashboard rendered with all four counts at 0. | Empty state verified |
| `/projects/:projectId/datasets` | `pages/dataset.tsx` | Dataset list/create | Empty list rendered with create/search affordances. | Empty route verified; create form not submitted |
| `/projects/:projectId/datasets/:datasetId` | `pages/dataset.tsx` | Versions/items/lock APIs | Visited using a nonexistent UUID; page showed a dataset detail shell with 0 counts, not a clear not-found state. | Route rendered; missing-resource behavior defective/unverified |
| `/projects/:projectId/prompts` | `pages/prompt.tsx` | Prompt list/create | Empty state rendered. | Empty route verified; create not submitted |
| `/projects/:projectId/prompts/:promptId` | `pages/prompt.tsx` | Prompt detail/delete | Visited nonexistent UUID; no valid prompt data flow was established. | Route rendered; detail behavior unverified |
| `/projects/:projectId/models` | `pages/models-list.tsx` | Model list/create/test/delete | Empty state and disabled one-page pager rendered. | Empty route verified; model workflow unverified |
| `/projects/:projectId/models/:modelId` | `pages/model.tsx` | Model detail/update/test/delete | Visited nonexistent UUID; detail response behavior not validated. | Route rendered; detail behavior unverified |
| `/projects/:projectId/runs` | `pages/run.tsx` (`RunListPage`) | Run list/create | Empty route rendered. | Empty route verified; evaluation flow unverified |
| `/projects/:projectId/runs/:runId` | `pages/run.tsx` (`RunPage`) | Run/items/execute/cancel/progress | Visited nonexistent UUID; no execution state was exercised. | Route rendered; detail/workflow unverified |
| `/projects/:projectId/comparisons` | `pages/comparison.tsx` (`ComparisonsListPage`) | Comparison list/create | Empty state says create from API/workflow; no UI create action. | Empty state verified; workflow incomplete |
| `/projects/:projectId/comparisons/:comparisonId` | `pages/comparison.tsx` (`ComparisonPage`) | Comparison details | Nonexistent UUID path visited; component returns `null` when data is absent. | Route rendered blank for missing result; defect |
| `/projects/:projectId/gates` | `pages/gate.tsx` (`GatesListPage`) | Gate list/create | Empty state rendered. | Empty route verified; create/evaluation unverified |
| `/projects/:projectId/gates/:gateId` | `pages/gate.tsx` (`GatePage`) | Gate detail/update/enable/disable | Nonexistent UUID path visited; detail operation not established. | Route rendered; detail behavior unverified |
| `/projects/:projectId/alerts` | `pages/alert.tsx` (`AlertsPage`) | Alert list/acknowledge | Empty state and filter affordance rendered at both viewports. | Empty route verified; filters/acknowledgement unverified |
| `/projects/:projectId/alerts/:alertId` | `pages/alert.tsx` (`AlertPage`) | Alert details/acknowledge | Nonexistent UUID path visited. | Route rendered; detail behavior unverified |
| `/projects/:projectId/trends` | `pages/trend.tsx` | `GET /trends` | Empty data state rendered but min/max show Infinity/-Infinity. | Route verified; critical empty-state defect |
| `/projects/:projectId/trends/:trendId` | `pages/trend.tsx` | `GET /trends?metricName=...` | UUID is passed as metric name; zero points and Infinity/-Infinity rendered. | Route verified; route semantics/empty-state defect |
| `/projects/:projectId/settings` | `pages/settings.tsx` | Project/member operations | Route rendered with isolated project context; member update journey not performed. | Route rendered; settings operations unverified |

The route sweep is not a full feature pass. Except for project creation, it used empty resources and intentionally nonexistent UUIDs for detail templates. It does not verify populated details, error recovery, all controls, authorization-denied state, SSE progress, or evaluation/comparison workflows. The backend API endpoints exist for the main workflow, but route rendering alone does not establish UI integration correctness.

`/` and `/login` are public and outside this authenticated matrix. Unknown routes resolve to `NotFoundPage`.
