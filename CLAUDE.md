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

## Working rules

### Workflow

A feature moves through `INTENT.md` → `/grill-with-docs` → `/to-spec` → `/to-tickets` → `/implement`, one stage at a time. The developer starts each stage; finish the current one and wait for them to start the next. `/implement` reviews with `/code-review`, and its commit follows Review until clean below. Prompt the developer to clear the context and to review the spec and tickets manually when running implement.

Whenever you ask the developer for a manual check (a ticket's closing check under `/implement`, or any other), write its steps out in chat as a numbered checklist: where to go, what to do and what they should see at each step, including any setup (starting `pnpm dev`, opening devtools, switching the theme or the window width). Base them on the ticket's or spec's manual check, so the developer can follow along without opening the ticket. Take every URL, port, path, storage key and command in them from the project's config, scripts and code, never from a tool's default.

### Keep the build green

**Suspended (2026-11-29):** run nothing before a commit until the developer lifts the suspension. The text below stays for when the suspension ends.

Before every commit, run these from the repo root, with the same `pnpm`, Node and Terraform the developer uses: `pnpm install`, `pnpm lint` (the root's files, then both packages), `pnpm build` (both packages), `pnpm test` (both packages' unit tests), and a short `pnpm dev` start, which must serve the frontend on port 9000 and the API on port 3000. When a commit changes files in `infra/`, also run `terraform fmt -check -recursive infra` and `terraform validate` in each changed folder. Commit only when all of them pass: chain the checks and the commit with `&&`.

- A check that passes only through a workaround (another binary, an env var, a manual step) has failed. Report it and agree the fix with the developer before committing. Version bumps to dependencies or tooling must run with the developer's existing tools.
- A dependency that two or more packages list takes its version from the catalog in `pnpm-workspace.yaml`: write `catalog:` in each `package.json`.
- Every failure seen while verifying is real, including a one-off that looks environmental. Resolve it with the developer before calling the work done.
- Ask the developer to stop their `pnpm dev` before installing or removing dependencies. Start a test dev server only while theirs is stopped: every Vite server shares `frontend/node_modules/.vite/deps`, and the API's ports are fixed. Start it as `env -u CLAUDECODE -u AI_AGENT pnpm dev`, which runs Vite as the developer's own `pnpm dev` does (not a workaround): Vite changes its config when it detects an agent, and the deps would be rebuilt each time the two servers alternate. `pnpm test:e2e` starts its own `pnpm dev`, so start it the same way: `env -u CLAUDECODE -u AI_AGENT pnpm test:e2e`. Stop it by its process IDs, never with `pkill -f`.

### AWS and Terraform

Anything that changes AWS waits for the developer's yes: `pnpm deploy:dev`, `terraform apply`, `import` and `state` commands, and requests that write data. Read-only commands, such as `terraform plan -lock=false`, need no yes. The API's rules live in `docs/`: [`local-development.md`](docs/local-development.md) (running both servers), [`adding-and-removing-resources.md`](docs/adding-and-removing-resources.md) (every place a resource touches, with code templates), and [`logging.md`](docs/logging.md) (the logs and the outcome codes). When a file or folder is added, moved or removed, update [`docs/structure.md`](docs/structure.md).

### Review until clean

After `/code-review`, repeat: fix the findings, verify as above, then have both the Standards and the Spec agents review again. Commit once both report nothing to fix. When the only fixes are wording changes, a re-review is usually unnecessary: use judgment, and re-review when a wording fix changes a fact, an instruction or the meaning. Tell the developer which round a change is on.

### Code conventions

The coding rules are in [`CODING_STANDARDS.md`](CODING_STANDARDS.md). Read it before you write or review code.

### Grilling sessions

Start from the feature's `INTENT.md`, following `docs/agents/issue-tracker.md` for the feature slug and when the folder or `INTENT.md` is missing. Write each round's questions to `docs/planning/<feature-slug>/questions-round-NN.md`, numbered with two digits from `01`, with an empty **Answer:** under each question, and give only a short pointer in chat. A grilling session produces documents only (the round files, `decisions.md`, `GLOSSARY.md`, ADRs) and ends with the shared-understanding summary; implementation starts separately.
