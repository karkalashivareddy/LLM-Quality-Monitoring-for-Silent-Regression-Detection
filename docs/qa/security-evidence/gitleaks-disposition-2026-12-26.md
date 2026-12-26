# Gitleaks history disposition - 2026-12-26

## Scope and method

Gitleaks v8.30.1 scanned the implementation branch's complete available history using a read-only temporary mirror. The redacted report is `gitleaks-history-final-20261226.redacted.json`. Four detections occur on three file/commit locations; two detections are the same test-profile line (direct and decoded-base64 forms). Secret values and fingerprints are intentionally omitted.

## Findings

| Finding | Commit and file | Provenance and use | Disposition |
|---|---|---|---|
| Test profile, direct | `10de9e6fc4d51fbe41136b0ff6ba70ee324aaa85`, `backend/src/test/resources/application-test.yml:15` | A static value under the Spring `test` profile. The test profile is used by automated tests; the string is a synthetic fixture, not a provider credential. Current test configuration still contains a test-only static encryption fixture. No evidence in this repository shows it used outside test contexts. | Synthetic test-only. No production rotation indicated by repository evidence. If it was copied into a non-disposable runtime or used to encrypt real credentials, rotate/migrate those records as described below. |
| Test profile, decoded form | Same commit/file/line as above | Gitleaks also identified the decoded form of the same base64 fixture. This is not a fourth independent key. | Same disposition as the direct test finding. |
| Local profile and CI | Local key introduced at `0ade865025895f7a112560196afcca1a506ea195` in `backend/src/main/resources/application-local.yml:5`; same key later placed in CI at `1fab4e1b7e65c5c1305160025dad49f4985aba08` in `.github/workflows/backend.yml:82`. Fingerprint-only comparison confirms those two entries were byte-for-byte identical. | Commit subjects and locations show a development/local profile value reused by the Maven CI test job. The value was available in public repository history. `EncryptionService` consumes the configured master key for encrypted provider credentials; local-profile use could therefore protect local Mongo records if the profile was run with such records. The workflow invokes `mvnw verify` against disposable CI MongoDB and did not target production infrastructure. | Synthetic-looking shared development/CI key, not evidence of production use. The repository cannot establish whether any developer or staging database stored ciphertext under it. Local profile was changed to environment input by `7063d9e` on 2026-12-25. Current CI no longer stores this static value and creates a per-run encryption key. |

## Exposure assessment and required action

- There is no evidence in tracked configuration or the CI workflow that these values were production secrets. Production configuration uses external environment/secret-store inputs, and no production credentials or customer data were accessed in this review.
- The local-profile key is not proven operationally unused: it was wired to the application encryption service, so real credentials may have been encrypted by a developer or non-production database. Repository history alone cannot prove whether that happened.
- Do not rewrite history. Do not rotate production keys without owner authorization. Ask the owner/operator to inventory local/staging stores that ever ran the local profile before `7063d9e` and determine whether records were encrypted under the public value.
- If any non-disposable store used it, stage a versioned old/new key transition: retain the old key only for decrypt, write with a fresh externally managed key, re-encrypt every affected credential, verify readback and backup/restore, then retire the old key after the encrypted-record inventory is empty. Rotate the upstream provider credential too if its ciphertext or plaintext may have been accessible. Record operator and evidence; do not place key material in this report.
- The test-profile fixture should remain isolated to tests. Never reuse it for local/staging/production data.

## Current checks

- Current source-tree scan after replacing the static CI master key: Gitleaks v8.30.1, 73,456,174 bytes scanned, zero findings; report `gitleaks-source-final-20261226.json`. The test fixture remains synthetic test-only; no allowlist or finding suppression was added.
- The CI workflow now generates `CRYPTO_MASTER_KEY` with `openssl rand -base64 32` for each run and no longer injects a fixed `JWT_SECRET` that conflicted with the config-tree integration test.
- Historical scan findings remain in history and are not represented as remediated by the current-tree scan. Security provenance gate stays BLOCKED pending owner/operator confirmation for any local-profile data outside disposable testing.

## Superseding current-tree scan - 2026-12-26

After the CI workflow, login correction, snapshots and handoff evidence were finalized, Gitleaks v8.30.1 scanned 30,512,451 bytes in 6.23 seconds and reported no findings. The empty JSON report is `gitleaks-source-final-20261226.json`. This scan covers the current working tree only; the four historical detections and operator key-provenance action above remain open.
