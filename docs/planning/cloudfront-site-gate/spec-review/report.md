# Spec review report: cloudfront-site-gate

## Round 1

- **Clean:** no
- **Reviewers:** a ran, b ran
- **Cost:** 48,284 tokens (a 23,496, b 24,788)

The two paraphrases agree. The spec has no Open Questions and no scenario tables.

| Finding | Severity | Group | Outcome |
| --- | --- | --- | --- |
| b-F1: the root ESLint config doesn't ignore `infra` | Major | Fix | Implementation Decisions: the root ESLint config ignores `infra`. Source: the root `eslint.config.js` ignores every package, and `eslint.config.base.js` has no `typescript-eslint` rules. |
| a-F1, b-F2: the lint coverage of the function file | Major | Fix | Implementation Decisions: the package's lint covers the function file with the same rules as in `api/` today. Source: `api/eslint.config.js` and the "copy of `api/eslint.config.js`" discretion entry. |
| a-F2: the typecheck coverage of the function file | Major | Fix | Implementation Decisions: the typecheck doesn't cover the function file, as today. Source: `include` in `api/tsconfig.json`. |
| a-F3: hard-coded package lists and the file map | Major | Fix (in part) | Scope step 7: add the new package's files to the file map. Source: the project's `CLAUDE.md`. The rest is contested: `scripts/check-infra.js` and `scripts/check-dev-start.js` hold no package list and no old path. |
| b-F4: the old-path update has no done condition | Major | Fix | Scope step 6: a search for `cloudfront-function/` outside `docs/planning/` finds nothing. Source: Scope step 6 and the Out of scope line about planning documents. |
| a-F4: the content of each commit | Major | Contest, as builder's discretion | The Commits discretion entry. Docs have no lint or type check. |
| a-F5: how to observe the root test run | Major | Contest, as builder's discretion | The finding asks how to check a rule. Today's `describe` titles name no path. |
| a-F6, b-F5: the dependency list and the lockfile | Major | Contest, as builder's discretion | "Everything else, the builder decides alone." The catalog fixes every version. `scripts/check-infra.js` runs `terraform init -backend=false`, which needs no AWS login. |
| b-F3: the API's configs and the Vitest include | Major | Contest | `api/vitest.config.ts`, `api/tsconfig.json` and `api/eslint.config.js` don't name the old folders. The copied Vitest config includes only `tests/**/*.test.ts`, so `.terraform/` doesn't match. |

## Round 2

- **Clean:** yes
- **Reviewers:** a ran, b ran
- **Cost:** 51,766 tokens (a 26,484, b 25,282)

Both reviewers reported no findings. The two paraphrases agree on every behavior.

## Settled list

- a-F3 (package lists in the check scripts): contested, `scripts/check-infra.js` and `scripts/check-dev-start.js` hold no package list and no old path.
- a-F4 (the content of each commit): contested, the Commits entry in Builder's Discretion.
- a-F5 (how to observe the root test run): contested, a question about how to check a rule is builder's discretion.
- a-F6, b-F5 (the dependency list and the lockfile): contested, builder's discretion, and the catalog fixes every version.
- b-F3 (the API's configs and the Vitest include): contested, the API's configs don't name the old folders.
