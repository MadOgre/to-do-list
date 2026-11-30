# Spec review: reviewer b

## Paraphrase

I would move `api/cloudfront-function/viewer-request.js` to `infra/modules/app/cloudfront-site-gate.js` with `git mv`. I would update the `templatefile()` path in `site.tf`. I would make `infra/` a pnpm workspace package, `@to-do-list/infra`, with `package.json` (scripts `test`, `lint` and `typecheck`), `vitest.config.ts`, `tsconfig.json` and `eslint.config.js`. I would move the test to `infra/tests/cloudfront-site-gate.test.ts`, with the same case names and the same `renderTemplate`. I would delete the old folders in `api/` and update `docs/structure.md`, `infra/CLAUDE.md` and the file-map line about the API's tests. I would remove the observation about the move. I would make two commits. The function's AWS name and Terraform address stay the same. `terraform plan` must show no change.

## Findings

### F1 - Major - Root ESLint config is not mentioned

- **Where:** Implementation Decisions (new package); Invariants 5.
- **Problem:** The root `eslint.config.js` has `globalIgnores(["api", "common", "e2e", "frontend"])`, and root `pnpm lint` runs `eslint .`. The spec doesn't say to add `infra` to that list. Without it, the root run lints `infra/` with the base config only. That includes `cloudfront-site-gate.js`, which holds `${basic_auth_enabled}` placeholders, and it includes `.terraform/` folders. It also lints the package's own files a second time. The spec's "workspace file" step covers only `pnpm-workspace.yaml`.
- **Why it matters:** One builder adds `infra` to the root ignores. Another doesn't, and `pnpm verify` fails or lints twice. The behavior of `pnpm lint` differs.

### F2 - Major - Lint and typecheck coverage of the moved JS file is unspecified

- **Where:** Builder's Discretion (ESLint and TypeScript config).
- **Problem:** The api ESLint config applies the base rules to `**/*.{js,mjs,cjs,ts}`. The function source is a template, not valid plain JS in every case. The spec says nothing about whether the package's lint must cover `cloudfront-site-gate.js`, or ignore it, or whether the rule set stays as it was in `api/`. Today the file sits in `api/` and is linted by that config. The tsconfig `include` lists only `tests` and `vitest.config.ts`.
- **Why it matters:** Builders will lint the file under different rules, or not at all. Lint coverage of the function changes without a stated decision.

### F3 - Major - Test's source path and `.terraform` / cleanup details are open

- **Where:** Scope step 4; Invariant 3.
- **Problem:** "Remove the old function folder and the old test folder" is clear. But `api/tsconfig.json`, `api/eslint.config.js` and `api/vitest.config.ts` may name these folders (not verified). The spec doesn't say to check them. It also doesn't say how the `vitest.config.ts` in `infra/` finds tests (include pattern), for example whether it must avoid `.terraform/` folders that may hold JS or test files.
- **Why it matters:** Seam 2 depends on the root run finding the test. The Vitest include and exclude rules decide that.

### F4 - Major - "Update the comments in the moved files" has no target text

- **Where:** Scope step 6.
- **Problem:** The spec says to update the comments in the moved files, and the old path appears in the test (`../../cloudfront-function/viewer-request.js`, and likely in comments). No rule says what the comments must say. The new relative path from `infra/tests/` to `infra/modules/app/` is a decision the spec leaves out. Invariant 2 says that test names stay, but not the comments.
- **Why it matters:** Minor drift between builders. It is a checkable item only if a grep for the old path is part of the done condition, and the spec doesn't say that. Planning docs are excluded, so the scope of that grep is unclear.

### F5 - Major - The `pnpm-lock.yaml` and `pnpm install` effect is under-specified

- **Where:** Implementation Decisions, dependencies.
- **Problem:** The spec doesn't list which dependencies the package declares (`vitest`, `typescript`, `@types/node`, `eslint`, `globals`, `typescript-eslint`, maybe `@to-do-list/...`). It says they come "from the catalog" and are "cut down" from `api/`. A builder has to guess the exact list. The lockfile commit step is also unclear, since the two commits don't say which one holds `pnpm-lock.yaml`.
- **Why it matters:** Different dependency lists mean different lockfiles and a different lint result. Also `check-infra.js` runs Terraform checks when `infra/` changes, so the verification needs AWS-free `terraform init`. The spec doesn't say whether that passes offline.
