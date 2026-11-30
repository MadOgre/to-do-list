# Round 1 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

This round also asks two design questions (Q6 and Q7). Their answers don't depend on the scope answers, so asking them now saves a round.

❓ **Q1** - **Outcome**: Is this the one sentence that says what is true when this ships?

"The CloudFront Function's source is `infra/modules/app/cloudfront-site-gate.js`, next to `site.tf`, its test runs outside `api/`, and nothing in `api/` belongs to CloudFront."

➡️ Yes.

**Answer:**
Yes

---

❓ **Q2** - **Smallest useful version**: Is this the least that delivers the outcome?

1. Move `api/cloudfront-function/viewer-request.js` to `infra/modules/app/cloudfront-site-gate.js` with `git mv`, so that git keeps the file's history.
2. Change the path in `templatefile()` in `aws_cloudfront_function.viewer_request` in `infra/modules/app/site.tf`.
3. Move the test `api/tests/cloudfront-function/viewer-request.test.ts` out of `api/`, and make `pnpm test` and `pnpm verify` run it (Q6 decides where).
4. Remove the folders `api/cloudfront-function/` and `api/tests/cloudfront-function/`.
5. Remove the exception "and cloudfront-function/" from the `api/tests/` line in `docs/structure.md`. `CODING_STANDARDS.md` line 159 already says "`api/tests/` has the same folders as `api/src/`" with no exception, so `CODING_STANDARDS.md` needs no change.
6. Update every other mention of the old path: `docs/structure.md` (the `site.tf` entry), `infra/CLAUDE.md` and the comments in the moved files.
7. Remove the observation from `docs/planning/observations.md`.

➡️ Yes.

**Answer:**
Yes

---

❓ **Q3** - **Out of scope**: Is this list right? This feature will not:

- Change what the function does: the Staging Password check and the path rewrites stay the same.
- Rename the function in AWS. Q7 asks about this separately.
- Rename the Terraform address `aws_cloudfront_function.viewer_request`. A rename needs a `moved` block, and a later cleanup removes the `moved` block after every state applies it, as commit 5035be6 did for the KeyValueStore.
- Change `event_type = "viewer-request"` in `site.tf`. That value is CloudFront's own name for the moment when the function runs, so it stays.
- Edit old planning documents (`docs/planning/cloud-deployment/`, `docs/planning/prod-environment/` and others) that name the old path. They record history.

➡️ Yes.

**Answer:**
Yes

---

❓ **Q4** - **Invariants**: Must the feature keep each of these unchanged? Add or remove items.

1. The code that CloudFront runs. `templatefile()` in `site.tf` makes the same text from the moved file, so `terraform plan -lock=false` shows no change in Staging and in Production.
2. Every test case in today's `viewer-request.test.ts` still runs and passes, with the same names: the three source checks and the path and password cases.
3. The test still fills `${basic_auth_enabled}` the way `templatefile()` does, through its `renderTemplate` function.
4. The API's bundle. The esbuild command in `api/package.json` (`bundle`) never included the function, and it still won't.
5. `pnpm verify` and `pnpm check:dev-start` pass.

➡️ Yes, keep all five.

**Answer:**
Yes

---

❓ **Q5** - **Extra rounds**: Should the session skip both extra rounds?

- **Scenarios round: skip.** The feature adds no behavior. The test cases already exist, and invariant 2 keeps them.
- **Prior art question: skip.** Q6 already names the closest existing code for the test's new home.

➡️ Yes, skip both.

**Answer:**
Yes

---

❓ **Q6** - **Where does the test run?** Vitest is set up only in `api/` today: `api/vitest.config.ts` includes `tests/**/*.test.ts`, and `infra/` has no `package.json`. The root `pnpm test` runs `pnpm -r test`, so only workspace packages run tests. Also, `api/eslint.config.js` lints the function today. The function has an ESLint comment that names a `@typescript-eslint` rule, so the file needs a lint config with `typescript-eslint`.

- **A.** Make `infra/` a workspace package, `@to-do-list/infra`. It gets its own `package.json` with `test`, `lint` and `typecheck` scripts, a `vitest.config.ts`, a `tsconfig.json` and an `eslint.config.js`, copied from `api/` and cut down. The dependencies come from the catalog (`vitest`, `eslint`, `typescript`, `typescript-eslint`, `@types/node`, `globals`), so no new library and no new version. Add `infra` to `packages` in `pnpm-workspace.yaml`.
- **B.** Keep the test in `api/`'s Vitest run, but put the test file in `infra/`. Change `include` in `api/vitest.config.ts` to also take `../infra/**/*.test.ts`. This is small, but `api/` still runs and lints code that isn't the API's.
- **C.** Rewrite the test for Node's own test runner (`node --test`), and run it from a root script. This needs no new package, but every assertion changes from Vitest's `expect` to `node:assert`.

📏 **Scope:** Option A adds a new workspace package.
   **Now:** The function and its test get a clear owner, with their own lint and test. The cost is about five small config files and one `pnpm install`.
   **Follow-up:** Option B now, and A later, costs the same work twice.

➡️ A. Q2 says that nothing in `api/` belongs to CloudFront, and only A meets that. Adding the package changes the lockfile, so the builder will ask you to stop `pnpm dev` before `pnpm install`.

**Answer:**
A

---

❓ **Q7** - **Should the function keep its AWS name `${local.prefix}-viewer-request`?** `site.tf` sets `name = "${local.prefix}-viewer-request"`. The AWS provider replaces a CloudFront Function when its name changes. So a new name means a new function, a change to the distribution and a delete of the old function, in Staging and in Production, through `pnpm deploy:staging` and `pnpm deploy:prod`.

- **A.** Keep the AWS name. Invariant 1 holds, and no deploy is needed.
- **B.** Rename the function in AWS to `${local.prefix}-site-gate`. Both environments need a deploy, and the distribution updates for some minutes.
- **C.** Defer the AWS rename to a follow-up.

📏 **Scope:** Option B adds a replacement of an AWS resource in two environments.
   **Now:** The AWS console shows the same name as the file. The cost is two deploys, each with your yes.
   **Follow-up:** The rename costs the same later, and the move doesn't make it harder.

➡️ A. The AWS name is out of sight in daily work, and keeping it means that the move needs no deploy.

**Answer:**
A

---
