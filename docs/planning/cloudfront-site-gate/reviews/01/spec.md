# Spec review: ticket 01, move the CloudFront Function to infra/

Axis: spec. Base: 90e98ee. Commits: e870b5a (move and package), 42e609e (docs and observation). These are the two commits that Builder's Discretion asks for.

## Findings

None.

## What I checked

- Steps 1 to 4: `git mv` keeps the history. The function source rename has 100% similarity. `site.tf:69` reads `${path.module}/cloudfront-site-gate.js` with the same `basic_auth_enabled` map. The function name, the Terraform address and `event_type` do not change. The old `api/` folders are gone.
- Step 3, seam 2: the root `test` script is `pnpm -r test`, and `pnpm-workspace.yaml` lists `infra`. The root run therefore includes `@to-do-list/infra`'s `vitest run`.
- Step 6: a search for `cloudfront-function` outside `docs/planning/` finds nothing.
- Steps 5, 7 and 8: `docs/structure.md` drops the exception and lists the new package files. `observations.md` drops the entry.
- Package files: `infra/eslint.config.js` is the API's config with `**/.terraform` in place of `dist`, so `.js` files get linted with the type-aware rules turned off. `infra/tsconfig.json` includes `tests` and `vitest.config.ts`. `infra/vitest.config.ts` matches the API's config. The package has only the `typecheck`, `lint` and `test` scripts. Every devDependency is `catalog:`.
- Root ESLint ignores `infra`. `verification.md` lists `infra`. `infra/CLAUDE.md` adds the package line and updates the function row.
- Testing criteria: the moved test changes only the `readFileSync` path (`infra/tests/cloudfront-site-gate.test.ts:48`). The `describe` and `it` names, `renderTemplate` and the literal expectations do not change. The named `describe` exists at line 121. The test is not tautological, and the seam does not change.

## Not verifiable by reading

- `terraform plan` shows no change. This check is manual, and the developer runs it.
- `pnpm verify` and `pnpm check:dev-start` pass. The commit checks run.
