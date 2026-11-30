# Round 2 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

This is the final round. The design tree has no open branch, so this round also holds the builder's discretion question, to save a round.

❓ **Q1** - **Builder's discretion**: The builder decides these alone, with the values below. Do you want to set any of them yourself?

- **Test file:** `infra/tests/cloudfront-site-gate.test.ts`. Each package keeps its tests in `tests/`, and the test's name follows the function's file name.
- **Test names:** the `describe` and `it` names stay as they are today, for invariant 2.
- **Package scripts:** `test`, `lint` and `typecheck` only. The package has no `dev` and no `build`, so `pnpm dev` and `pnpm build` skip it.
- **ESLint config:** a copy of `api/eslint.config.js`, with `.terraform` in `globalIgnores` instead of `dist`. The `.terraform/` folders hold downloaded providers.
- **TypeScript config:** a copy of `api/tsconfig.json`, with `include` set to `tests` and `vitest.config.ts`.
- **`infra/CLAUDE.md`:** add one line that says that `infra/` is also the workspace package `@to-do-list/infra`, for the function's test. Update the CloudFront Function row in the "where to find" table.
- **Glossary:** no new term. "Site gate" is a file name, not a project term.
- **Commits:** one commit for the move and the new package, and a second commit for the docs and the observation.

Everything else, the builder decides alone.

➡️ Yes, keep all eight values.

**Answer:**
Yes

---

❓ **Q2** - **Shared-understanding summary**: Is this the shared understanding?

**Outcome.** The CloudFront Function's source moves to `infra/modules/app/cloudfront-site-gate.js`, next to `site.tf`. Its test moves to `infra/tests/`, and nothing in `api/` belongs to CloudFront.

**Main decisions.** `infra/` becomes the workspace package `@to-do-list/infra`, with its own Vitest, ESLint and TypeScript configs, and dependencies from the catalog. `pnpm test` and `pnpm verify` run the test from the new package. The function keeps its AWS name `${local.prefix}-viewer-request` and its Terraform address `aws_cloudfront_function.viewer_request`. So the move needs no deploy. The docs drop the `cloudfront-function/` exception in `api/tests/`, and the observation leaves `observations.md`.

**Out of scope.** The function's behavior, the AWS name, the Terraform address, `event_type` and the old planning documents stay as they are.

**Invariants.** CloudFront runs the same code, and `terraform plan -lock=false` shows no change in Staging and in Production. Every test case still runs with the same name, and the test still fills the template as `templatefile()` does. The API's bundle doesn't change. `pnpm verify` and `pnpm check:dev-start` pass.

➡️ Yes.

**Answer:**
Yes

---

❓ **Q3** - **ADR candidates**: Should the session write no ADR?

The only candidate is "`infra/` is a workspace package". A reader could find a `package.json` in a Terraform folder surprising. But the decision is easy to reverse, and `docs/structure.md` and `infra/CLAUDE.md` will explain it. Undoing the decision would mean moving the test again and removing five config files.

➡️ Yes, write no ADR.

**Answer:**
Yes

---
