# Decisions: cloudfront-site-gate

## Scope

### Outcome

- **Question:** Is this the one sentence that says what is true when this ships?
- **Decision:** The CloudFront Function's source is `infra/modules/app/cloudfront-site-gate.js`, next to `site.tf`, its test runs outside `api/`, and nothing in `api/` belongs to CloudFront.
- **Why:** The developer accepted the recommendation. The function has nothing to do with the API, and its old name says when it runs, not what it does.
- **Rejected:** None.
- **Source:** questions-round-01.md, Q1

### Smallest useful version

- **Question:** Is this the least that delivers the outcome?
- **Decision:**
  1. Move `api/cloudfront-function/viewer-request.js` to `infra/modules/app/cloudfront-site-gate.js` with `git mv`, so that git keeps the file's history.
  2. Change the path in `templatefile()` in `aws_cloudfront_function.viewer_request` in `infra/modules/app/site.tf`.
  3. Move the test `api/tests/cloudfront-function/viewer-request.test.ts` out of `api/`, and make `pnpm test` and `pnpm verify` run the test.
  4. Remove the folders `api/cloudfront-function/` and `api/tests/cloudfront-function/`.
  5. Remove the exception "and cloudfront-function/" from the `api/tests/` line in `docs/structure.md`. `CODING_STANDARDS.md` needs no change.
  6. Update every other mention of the old path: `docs/structure.md`, `infra/CLAUDE.md` and the comments in the moved files.
  7. Remove the observation from `docs/planning/observations.md`.
- **Why:** The developer accepted the recommendation.
- **Rejected:** None.
- **Source:** questions-round-01.md, Q2

### Out of scope

- **Question:** Is this list right?
- **Decision:** This feature will not:
  - Change what the function does. The Staging Password check and the path rewrites stay the same.
  - Rename the function in AWS. See "The function keeps its AWS name".
  - Rename the Terraform address `aws_cloudfront_function.viewer_request`. A rename needs a `moved` block and a later cleanup.
  - Change `event_type = "viewer-request"` in `site.tf`. That value is CloudFront's own name for the moment when the function runs.
  - Edit old planning documents that name the old path. They record history.
- **Why:** The developer accepted the recommendation.
- **Rejected:** None.
- **Source:** questions-round-01.md, Q3

### Extra rounds

- **Question:** Should the session skip both extra rounds?
- **Decision:** Skip the scenarios round and the prior art question.
- **Why:** The feature adds no behavior, and the test cases already exist. The question about the test's home already names the closest existing code.
- **Rejected:** Running either round.
- **Source:** questions-round-01.md, Q5

## Invariants

- **Question:** Must the feature keep each of these unchanged?
- **Decision:** Keep all five:
  1. The code that CloudFront runs. `templatefile()` in `site.tf` makes the same text from the moved file, so `terraform plan -lock=false` shows no change in Staging and in Production.
  2. Every test case in today's `viewer-request.test.ts` still runs and passes, with the same names: the three source checks and the path and password cases.
  3. The test still fills `${basic_auth_enabled}` the way `templatefile()` does, through its `renderTemplate` function.
  4. The API's bundle. The `bundle` script in `api/package.json` never included the function, and it still won't.
  5. `pnpm verify` and `pnpm check:dev-start` pass.
- **Why:** The developer accepted the recommendation.
- **Source:** questions-round-01.md, Q4

## The test's home

### `infra/` becomes a workspace package

- **Question:** Where does the test run?
- **Decision:** A. Make `infra/` a workspace package, `@to-do-list/infra`. The package gets its own `package.json` with `test`, `lint` and `typecheck` scripts, a `vitest.config.ts`, a `tsconfig.json` and an `eslint.config.js`, copied from `api/` and cut down. The dependencies come from the catalog, so the feature adds no new library and no new version. Add `infra` to `packages` in `pnpm-workspace.yaml`.
- **Why:** Only this option leaves nothing in `api/` that belongs to CloudFront. The function and its test get a clear owner, with their own lint and test.
- **Rejected:**
  - B. Keep the test in `api/`'s Vitest run, with the test file in `infra/`: `api/` still runs and lints code that isn't the API's.
  - C. Rewrite the test for Node's own test runner: every assertion changes from Vitest's `expect` to `node:assert`.
- **Source:** questions-round-01.md, Q6

## The AWS name

### The function keeps its AWS name

- **Question:** Should the function keep its AWS name `${local.prefix}-viewer-request`?
- **Decision:** A. Keep the AWS name.
- **Why:** The AWS provider replaces a CloudFront Function when its name changes. Keeping the name means that the move needs no deploy, and invariant 1 holds.
- **Rejected:**
  - B. Rename the function in AWS to `${local.prefix}-site-gate`: both environments need a deploy, and the distribution updates for some minutes.
  - C. Defer the AWS rename to a follow-up.
- **Source:** questions-round-01.md, Q7

## Verified Another Way

### `terraform plan` shows no change

- **Question:** Should the spec use two test seams, with the `terraform plan` check under "Verified another way"?
- **Decision:** Yes. Run `terraform plan -lock=false` in Staging and in Production by hand. Each plan must show no change. The check proves invariant 1, and the command needs the developer's AWS login.
- **Why:** The real function runs only in CloudFront, so no automated test on the developer's machine can prove that CloudFront runs the same code.
- **Rejected:** None.
- **Source:** the seams check of `/forge:to-spec`

## Builder's Discretion

- **Test file:** `infra/tests/cloudfront-site-gate.test.ts`. Each package keeps its tests in `tests/`, and the test's name follows the function's file name.
- **Test names:** the `describe` and `it` names stay as they are today, for invariant 2.
- **Package scripts:** `test`, `lint` and `typecheck` only. The package has no `dev` and no `build`, so `pnpm dev` and `pnpm build` skip it.
- **ESLint config:** a copy of `api/eslint.config.js`, with `.terraform` in `globalIgnores` instead of `dist`. The `.terraform/` folders hold downloaded providers.
- **TypeScript config:** a copy of `api/tsconfig.json`, with `include` set to `tests` and `vitest.config.ts`.
- **`infra/CLAUDE.md`:** add one line that says that `infra/` is also the workspace package `@to-do-list/infra`, for the function's test. Update the CloudFront Function row in the "where to find" table.
- **Glossary:** no new term. "Site gate" is a file name, not a project term.
- **Commits:** one commit for the move and the new package, and a second commit for the docs and the observation.

Source: questions-round-02.md, Q1. The developer accepted every value. The developer also chose to write no ADR (questions-round-02.md, Q3).

Everything else, the builder decides alone.

## Ruling during implementation

- **Ticket 01 keeps two commits.** `/forge:implement` squashes each ticket to one commit by default. The developer chose to keep the two commits of the "Commits" decision above (2026-11-30). Source: `rulings.md`.
