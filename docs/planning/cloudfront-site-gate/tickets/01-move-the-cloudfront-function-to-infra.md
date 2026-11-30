# 01 - Move the CloudFront Function and its test to `infra/`

**Status:** todo
**Blocked by:** None
**Model:** sonnet
**Skills:** None
**Pattern:** `api/package.json`, `api/vitest.config.ts`, `api/tsconfig.json` and `api/eslint.config.js`: copy the `test`, `lint` and `typecheck` scripts, the Vitest config, the TypeScript config and the ESLint config, and cut them down as the spec's Builder's Discretion says. Don't copy the `dev`, `build`, `bundle`, `invoke` or database scripts, the runtime dependencies, or `dist` in the ESLint ignores.

## What to build

The CloudFront Function's source leaves `api/` and lives next to the Terraform that deploys the function, under the name `cloudfront-site-gate.js`. The function's test leaves `api/` too, and runs from the new workspace package `@to-do-list/infra`. The root `pnpm test` and `pnpm verify` run the test. CloudFront runs the same code as before, so the move needs no deploy. The docs name the new paths, and the observation about the move leaves the observations file.

Do all eight steps of the spec's "Smallest useful version", in the two commits that the spec's Builder's Discretion names.

## Seam under test

- **Seam 1:** the filled function source, run in a Node `vm` sandbox. The moved test already drives the function there.
- **Seam 2:** the root `pnpm test`, and `pnpm verify`. The root run must include the moved test.

## Do not

- Don't change what the function does. The Staging Password check and the path rewrites stay the same.
- Don't rename the function in AWS. The function keeps the AWS name `${local.prefix}-viewer-request`.
- Don't rename the Terraform address `aws_cloudfront_function.viewer_request`.
- Don't change the `event_type` value `viewer-request` in the Terraform.
- Don't edit old planning documents that name the old path.
- Don't keep the test in the API's Vitest run with the test file in `infra/`.
- Don't rewrite the test for Node's own test runner.
- Don't add a new library or a new version. Every dependency of the new package comes from the catalog.
- Keep the spec's five invariants. CloudFront runs the same code, and every test case keeps its name. The test keeps the same `renderTemplate` fill, and the API bundle stays the same. `pnpm verify` and `pnpm check:dev-start` pass.

## Testing acceptance criteria

The spec has no scenario tables. This ticket proves both of the spec's rules:

- [ ] **The function behaves as before, for every request.** Every test case of today's test passes from the new package, with the same `describe` and `it` names.
- [ ] **The root test run includes the function's test.** The root `pnpm test` runs the moved test cases from `@to-do-list/infra`.

## Acceptance criteria

- [ ] No file outside `docs/planning/` names `cloudfront-function/`.
- [ ] The root ESLint config ignores `infra`, and the package's own lint covers the function file.
- [ ] The file map lists the new package's files, and no longer has the "and cloudfront-function/" exception.
- [ ] The verification guide lists `infra` among the packages that the per-commit type check names. The guide lists the packages by name today, and the new package's tests are TypeScript.
- [ ] The commit checks in the verification guide pass before each commit.
- [ ] `pnpm verify` and `pnpm check:dev-start` pass. Ask the developer to stop `pnpm dev` first, because `pnpm install` and the dev-server check need the developer's server stopped.
- [ ] **Verified another way:** the developer runs `terraform plan -lock=false` in Staging and in Production. Each plan shows no change.

## Notes

(Empty. `/forge:implement` adds notes here.)
