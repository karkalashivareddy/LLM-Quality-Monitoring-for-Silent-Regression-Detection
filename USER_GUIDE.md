# LLMQ user guide

LLMQ runs as a local self-hosted stack. Follow [local setup](DEV_SETUP.md) to create the initial administrator and start MongoDB, the API and the frontend. Sign in at `/login`. Accounts are provisioned by an administrator; there is no public registration or invitation flow.

## Projects and access

Administrators can create projects. Project membership controls access to datasets, prompts, model configurations, runs, comparisons, gates, alerts and trends. `ADMIN` and `EDITOR` members can create and execute evaluations; `VIEWER` members have read access. Server-side authorization is authoritative even if a control is hidden in the interface. The [API contract](docs/API_CONTRACT.md) describes mapped operations.

## Prepare an evaluation

1. Create a project and a dataset. Add a dataset version with case inputs and expected outputs. The dataset page can preview CSV import.
2. Create a prompt template. `{{input}}` inserts the dataset item's input.
3. Create a model configuration. Choose the deterministic `mock` provider for an offline, reproducible run. The optional OpenAI-compatible adapter requires an explicitly configured endpoint and credential; provider calls may incur cost.
4. Create a run using a dataset version, prompt version and model configuration. Execute it and monitor the run detail and progress. Completed item scores are persisted with the run snapshot.

The executor has a bounded queue and supports cancellation. Failed or incomplete runs are not eligible as completed comparison inputs. Provider calls may happen at least once after restart recovery; use an isolated test provider when rehearsing.

## Compare paired runs

Choose distinct completed baseline and candidate runs from the same project and dataset version. Both runs must contain the same scored dataset items. Select an enabled gate policy or use the project default. The report records per-metric direction, paired sample count, interval, p-value, Holm adjustment, practical tolerance and verdict.

- `REGRESSION` means the evidence supports degradation under the configured policy.
- `IMPROVEMENT` means the evidence supports improvement.
- `PASS` requires the policy's noninferiority evidence; absence of a significant regression alone is insufficient.
- `INCONCLUSIVE` means the data do not support a release conclusion, including insufficient or degenerate evidence.

Binary metrics use exact McNemar testing and a Tango paired score interval. Continuous metrics use a seeded paired bootstrap and a 100 non-degenerate-pair minimum for PASS. These intervals have documented small-sample and distributional limits; read [the methodology](docs/METHODOLOGY.md) before using a verdict for a consequential decision.

## Gates, alerts and trends

Gate policies set alpha, target power, metric direction and tolerance. A regression comparison can create an in-app alert. Open Alerts to inspect and acknowledge it. Trends show persisted metric history after completed evaluations. Alert webhooks and a CI exit-code command are not implemented.

## Troubleshooting

- If sign-in fails, verify the local API and MongoDB health with `docker compose ps`, then check the backend logs. An existing account is not reset by administrator bootstrap.
- If a run fails, inspect the run and item statuses, provider configuration and backend logs. A failed item is never silently excluded from a comparison.
- If a comparison is inconclusive, inspect matched pair counts, confidence bounds, tolerance and sample guidance. Larger datasets may help, but no fixed size guarantees a conclusion.
- If a page shows access denied, confirm both account role and project membership with the administrator.

Production-profile API documentation is disabled. Local API details are in [the contract](docs/API_CONTRACT.md); release evidence and limits are in [verification](docs/VERIFICATION.md) and [known limitations](docs/KNOWN_LIMITATIONS.md).
