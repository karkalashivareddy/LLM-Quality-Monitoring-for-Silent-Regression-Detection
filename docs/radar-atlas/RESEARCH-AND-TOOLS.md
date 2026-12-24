# Research and tool decisions

## Model and agent operation

OpenAI's model page describes GPT-6 Luna as a focused high-volume model and lists its supported reasoning settings and context/output limits. The published page at review listed a 1,050,000-token context window and 128,000 maximum output tokens. Verify the current model ID, entitlement, limits and reasoning settings in your actual client before use. A context window is not a guarantee of effective recall, tool access, unlimited runtime or uninterrupted execution.

- Model details https://developers.openai.com/api/docs/models/gpt-6-luna
- Model selection https://developers.openai.com/api/docs/guides/model-selection
- Prompt and skill guidance https://developers.openai.com/blog/rethinking-skills-and-prompts-for-gpt-6-astra
- Skill evaluation https://developers.openai.com/blog/eval-skills
- Agent instructions https://developers.openai.com/codex/guides/agents-md/
- Project skills https://developers.openai.com/codex/skills/
- Isolated worktrees https://developers.openai.com/codex/app/worktrees/

Use bounded tasks with explicit input files, acceptance criteria, tool results and checkpoints. Complex cross-service reasoning and visual judgment may need additional review. Model settings cannot grant missing tools. When a context or runtime limit approaches, write a checkpoint and resume in a new authorized session. Do not assume an autonomous session can run forever.

## Technical references

- Holm reference https://stat.ethz.ch/R-manual/R-devel/library/stats/html/p.adjust.html
- Exact binomial reference https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.binomtest.html
- Bootstrap methods https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.bootstrap.html
- MongoDB transactions https://www.mongodb.com/docs/manual/core/transactions/
- Spring Security https://docs.spring.io/spring-security/reference/
- SSRF prevention https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html
- Browser snapshot testing https://playwright.dev/docs/test-snapshots
- Accessibility testing https://playwright.dev/docs/accessibility-testing
- WCAG 2.2 https://www.w3.org/TR/WCAG22/

These references guide design and validation. They do not certify this implementation. Recheck current official documentation against the installed versions.

## Project-local skills

The project already contains .agents/skills/llmq-frontend, llmq-backend and frontend-design. The last is the unmodified Anthropic frontend-design skill with its Apache 2.0 license, pinned to 719bc4d770751e89b8937629f83a2f87bcdef070. Confirm your agent discovers project-local skills. The LLMQ specifications govern project-specific decisions.

Optional Spring reference https://github.com/Amplicode/spring-skills at bf19b3c41423a81dd5c2870c407110df846b56b7. Its spring-explore and spring-security-configuration skills expect an Amplicode MCP setup and may target different persistence or security patterns. This repository uses MongoDB, so do not apply JPA recipes blindly. No license file was found in the inspected root. It is linked for review and is not bundled. Check licensing and compatibility before installing it.

For an approved optional local review, clone the upstream into a temporary directory, check out the pinned revision, inspect its files and instructions, and check the license. Only copy permitted relevant skills into the project's .agents/skills after review. Do not run global installers or activate IDE/MCP access automatically. If unavailable, use the included LLMQ backend skill and official documentation.

## Tools

Use the repository's Maven wrapper, Java 21, Node version compatible with the lockfile, npm ci and the existing Playwright dependency. Install browser binaries using the official Playwright CLI only when network access is authorized. Use Docker with an isolated MongoDB replica set for integration tests. Inspect scripts before running them. No live provider credentials are needed for deterministic fixtures.

Avoid installing global packages, executing remote shell scripts or connecting production services. Add dependencies only with a recorded reason, lockfile update and license/security review.
