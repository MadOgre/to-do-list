## Code map

Each subsystem has its own `CLAUDE.md`: a short routing map of its data flow, its entry points and a "where to find" table. Claude Code loads one when you read a file in its folder. To locate code, read the subsystem's map first, and open only the files that it names:

- `frontend/CLAUDE.md`: the React app, from Pages through API Hooks and API Functions to the API.
- `api/CLAUDE.md`: the Lambda router, `routes.json`, the dev server and the logs.
- `common/CLAUDE.md`: the zod schemas and types that `api/` and `frontend/` share.
- `e2e/CLAUDE.md`: the Playwright tests, which drive the whole app in a browser, and how a run starts its servers.
- `infra/CLAUDE.md`: the Terraform configurations, and which resource holds which setting.

For a one-line note on every file, read `docs/structure.md`. For the project's terms, read `GLOSSARY.md`. For the coding rules, read `CODING_STANDARDS.md`.

## Agent skills

### Issue tracker

Issues and specs are local markdown files under `docs/planning/`, one folder per feature, each starting from an `INTENT.md`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix, and done for a finished ticket. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Verification

Lint and type checks on the committed files before each commit; `pnpm verify` and `pnpm check:dev-start` before each PR. See `docs/agents/verification.md`.

## Working rules

### Workflow

A feature moves through the skills of the developer's Forge plugin: `/forge:kickoff` (which creates `INTENT.md`) → `/forge:grill-with-docs` → `/forge:to-spec` → `/forge:spec-review` → `/forge:to-tickets` → `/forge:implement` → `/forge:pr`, one stage at a time. The developer starts each stage; finish the current one and wait for them to start the next. When you name the next stage, name the next one in this list. `/forge:implement` reviews with `/forge:code-review`, and its commit follows Review until clean below. Prompt the developer to clear the context and to review the spec and tickets manually when running implement.

Whenever you ask the developer for a manual check (a ticket's closing check under `/forge:implement`, or any other), write its steps out in chat as a numbered checklist: where to go, what to do and what they should see at each step, including any setup (starting `pnpm dev`, opening devtools, switching the theme or the window width). Base them on the ticket's or spec's manual check, so the developer can follow along without opening the ticket. Take every URL, port, path, storage key and command in them from the project's config, scripts and code, never from a tool's default.

### Keep the build green

Check work as [`docs/agents/verification.md`](docs/agents/verification.md) describes: lint and type checks on the committed files before each commit, and `pnpm verify` and `pnpm check:dev-start` before each PR's push.

- Version bumps to dependencies or tooling must run with the developer's existing tools.
- A dependency that two or more packages list takes its version from the catalog in `pnpm-workspace.yaml`: write `catalog:` in each `package.json`.
- Ask the developer to stop their `pnpm dev` before installing or removing dependencies. Start a test dev server only while theirs is stopped, and only in one of two ways: `pnpm check:dev-start`, or `env -u CLAUDECODE -u AI_AGENT pnpm test:e2e`, because `pnpm test:e2e` starts its own `pnpm dev`. Both run Vite as the developer's own `pnpm dev` does (not a workaround): Vite changes its config when it detects an agent, and the deps in `frontend/node_modules/.vite/deps` would be rebuilt each time the two servers alternate. Stop a dev server by its process IDs, never with `pkill -f`.

### AWS and Terraform

Anything that changes AWS waits for the developer's yes: `pnpm deploy:staging`, `pnpm deploy:prod`, `terraform apply`, `import` and `state` commands, and requests that write data. The deploy workflows in `.github/workflows/` change AWS too, so these commands wait for the yes as well: `gh workflow run` of a deploy workflow, `gh run rerun` of a deploy run, a push of a Production Tag, and `gh pr merge`, because a merge into `master` deploys Staging. Read-only commands, such as `terraform plan -lock=false`, need no yes. If the AWS sign-in is missing or expired, stop at once and ask the developer to run `aws login`. Never work around the sign-in, skip the step or defer it. A builder or other subagent stops and reports the missing sign-in, and the agent that dispatched it asks the developer. The API's rules live in `docs/`: [`local-development.md`](docs/local-development.md) (running both servers), [`adding-and-removing-resources.md`](docs/adding-and-removing-resources.md) (every place a resource touches, with code templates), and [`logging.md`](docs/logging.md) (the logs and the outcome codes). When a file or folder is added, moved or removed, update [`docs/structure.md`](docs/structure.md).

### Review until clean

After `/forge:code-review`, repeat: fix the findings, run the commit checks of Keep the build green, then have both the Standards and the Spec agents review again. Commit once both report nothing to fix. When the only fixes are wording changes, a re-review is usually unnecessary: use judgment, and re-review when a wording fix changes a fact, an instruction or the meaning. Tell the developer which round a change is on.

### Code conventions

The coding rules are in [`CODING_STANDARDS.md`](CODING_STANDARDS.md). Read it before you write or review code.

### Grilling sessions

Start from the feature's `INTENT.md`, following `docs/agents/issue-tracker.md` for the feature slug and when the folder or `INTENT.md` is missing. Write each round's questions to `docs/planning/<feature-slug>/questions-round-NN.md`, numbered with two digits from `01`, with an empty **Answer:** under each question, and give only a short pointer in chat. A grilling session produces documents only (the round files, `decisions.md`, `GLOSSARY.md`, ADRs) and ends with the shared-understanding summary; implementation starts separately.
