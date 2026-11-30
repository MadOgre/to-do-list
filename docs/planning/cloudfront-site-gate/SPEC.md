# Spec: cloudfront-site-gate

## Scope

**Outcome:** The CloudFront Function's source is `infra/modules/app/cloudfront-site-gate.js`, next to `site.tf`, its test runs outside `api/`, and nothing in `api/` belongs to CloudFront.

**Smallest useful version:**

1. Move the CloudFront Function's source out of `api/` to `infra/modules/app/cloudfront-site-gate.js` with `git mv`, so that git keeps the file's history.
2. Point the Terraform `templatefile()` call of the CloudFront Function at the new file.
3. Move the function's test out of `api/`, and make `pnpm test` and `pnpm verify` run the test.
4. Remove the old function folder and the old test folder from `api/`.
5. Remove the "and cloudfront-function/" exception from the line about the API's tests in the file map. The coding standards need no change.
6. Update every other mention of the old path: the file map, the infra code map and the comments in the moved files. The step is done when a search for `cloudfront-function/` outside `docs/planning/` finds nothing. The names `viewer-request` and `viewer_request` stay where they name the AWS function, the Terraform address or the event type.
7. Add the new package's files to the file map. The project's `CLAUDE.md` asks for a file map update when a file or folder is added.
8. Remove the observation about the move from the observations file.

**Out of scope.** This feature will not:

- Change what the function does. The Staging Password check and the path rewrites stay the same.
- Rename the function in AWS.
- Rename the Terraform address `aws_cloudfront_function.viewer_request`. A rename needs a `moved` block and a later cleanup.
- Change `event_type = "viewer-request"` in the Terraform. That value is CloudFront's own name for the moment when the function runs.
- Edit old planning documents that name the old path. They record history.

## Behavior

The feature adds no behavior. The grill ran no scenarios round. These rules hold:

1. The function behaves as before, for every request. The feature is a move, not a change.
2. The root test run includes the function's test. The test must still guard the function after the test leaves `api/`.

### Verified another way

- **`terraform plan` shows no change.** Run `terraform plan -lock=false` in Staging and in Production by hand. Each plan must show no change. The check proves invariant 1, and the command needs the developer's AWS login. The real function runs only in CloudFront, so no automated test on the developer's machine can prove that CloudFront runs the same code.

## Invariants

1. The code that CloudFront runs. `templatefile()` in `infra/modules/app/site.tf` makes the same text from the moved file, so `terraform plan -lock=false` shows no change in Staging and in Production.
2. Every test case in today's `api/tests/cloudfront-function/viewer-request.test.ts` still runs and passes, with the same names: the three source checks and the path and password cases.
3. The test still fills `${basic_auth_enabled}` the way `templatefile()` does, through its `renderTemplate` function.
4. The API's bundle. The `bundle` script in `api/package.json` never included the function, and the bundle still won't include the function.
5. `pnpm verify` and `pnpm check:dev-start` pass.

## Implementation Decisions

- **`infra/` becomes a workspace package, `@to-do-list/infra`.** Only this option leaves nothing in `api/` that belongs to CloudFront. The package gets its own `package.json` with `test`, `lint` and `typecheck` scripts, a `vitest.config.ts`, a `tsconfig.json` and an `eslint.config.js`, copied from `api/` and cut down. Add `infra` to `packages` in the workspace file.
- **The package's dependencies come from the catalog.** The feature adds no new library and no new version. The new package changes the lockfile, so the builder asks the developer to stop `pnpm dev` before `pnpm install`.
- **The root ESLint config ignores `infra`, as the root ESLint config ignores every other package.** Each package has its own ESLint config. Without the ignore, the root `eslint .` lints `infra/` with the base config, which has no `typescript-eslint` rules.
- **The package's lint covers the function file with the same rules as in `api/` today.** The API's ESLint config lints every `.js` file in its package, with the type-aware rules turned off for plain JavaScript files. The copied config keeps that coverage.
- **The typecheck doesn't cover the function file, as today.** The API's TypeScript config doesn't include the function's folder, and the test reads the function file as text.
- **The function keeps its AWS name `${local.prefix}-viewer-request`.** The AWS provider replaces a CloudFront Function when its name changes. Keeping the name means that the move needs no deploy.
- **The function keeps its Terraform address `aws_cloudfront_function.viewer_request`.** A new address needs a `moved` block and a later cleanup.

Starting points: verify before trusting.
- `api/cloudfront-function/` (removed)
- `api/tests/cloudfront-function/` (removed)
- `infra/modules/app/site.tf`
- `infra/` (new package files and `infra/tests/`)
- `infra/CLAUDE.md`
- `eslint.config.js` (the root ESLint config)
- `pnpm-workspace.yaml`
- `pnpm-lock.yaml`
- `docs/structure.md`
- `docs/planning/observations.md`

## Testing Decisions

- **Seam 1: the filled function source, run in a Node `vm` sandbox.** The existing test drives the function there with viewer-request events, and checks the results as literal values. The seam stays the same, and only the file paths change. No higher seam can run the function on the developer's machine, because the real function runs only in CloudFront.
- **Seam 2: the root `pnpm test`, and `pnpm verify`.** This seam shows that the workspace finds the new package and runs the moved test there. Running Vitest inside `infra/` alone would not prove that the root run includes the test.
- **How much testing:** no new test case. The moved test keeps every case and every name (invariant 2). The `terraform plan` check under "Verified another way" covers invariant 1.
- **Similar existing tests:** the API's Vitest unit tests, with their config in the `api` package.

## Builder's Discretion

- **Test file:** `infra/tests/cloudfront-site-gate.test.ts`. Each package keeps its tests in `tests/`, and the test's name follows the function's file name.
- **Test names:** the `describe` and `it` names stay as they are today, for invariant 2.
- **Package scripts:** `test`, `lint` and `typecheck` only. The package has no `dev` and no `build`, so `pnpm dev` and `pnpm build` skip the package.
- **ESLint config:** a copy of `api/eslint.config.js`, with `.terraform` in `globalIgnores` instead of `dist`. The `.terraform/` folders hold downloaded providers.
- **TypeScript config:** a copy of `api/tsconfig.json`, with `include` set to `tests` and `vitest.config.ts`.
- **`infra/CLAUDE.md`:** add one line that says that `infra/` is also the workspace package `@to-do-list/infra`, for the function's test. Update the CloudFront Function row in the "where to find" table.
- **Glossary:** no new term. "Site gate" is a file name, not a project term.
- **Commits:** one commit for the move and the new package, and a second commit for the docs and the observation.

Everything else, the builder decides alone.

## Rejected Alternatives

- **Keep the test in the API's Vitest run, with the test file in `infra/`:** rejected because `api/` still runs and lints code that isn't the API's.
- **Rewrite the test for Node's own test runner:** rejected because every assertion changes from Vitest's `expect` to `node:assert`.
- **Rename the function in AWS to `${local.prefix}-site-gate`:** rejected because both environments need a deploy, and the distribution updates for some minutes.

## Open Questions

None.
