# Round 1 questions: scope

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

Read `github-actions-primer.md` in this folder first. Each question below has a **📘 Background** block that explains the GitHub Actions part of the question. The primer sections give more detail.

**What exists today.** These facts come from the repo and from read-only `gh` calls:

- The repo has no `.github/` folder, so no workflow exists.
- `master` has no ruleset and no branch protection. The repo `MadOgre/to-do-list` is public, and you are its admin.
- The repo has no git tags (`git tag` prints nothing).
- `pnpm deploy:staging` and `pnpm deploy:prod` (root `package.json`) run `pnpm build`, then `terraform apply`, then `bin/upload-frontend.sh`. `terraform apply` asks you to type `yes` when the plan has changes.
- No AWS identity for GitHub exists: no file in `infra/` mentions OIDC or GitHub.
- Earlier features left three jobs for this feature. `e2e-testing/decisions.md` deferred "The e2e run in GitHub Actions". `prod-environment/decisions.md` deferred "A guard on `pnpm deploy:prod`" and "CI deploys". ADR 0007 says "The CI feature adds the guard."

---

❓ **Q1** - **Outcome**: Is this the one sentence that is true for you when this feature ships?

> Every PR into `master` shows a green or red check for each test suite, and GitHub refuses the merge until all of them pass. Each merge then deploys `master` to Staging with no action from you. A button or a tag on the GitHub website then deploys the code that Staging runs to Production.

A word check: your intent says "a PR from master". The sentence above reads that as "a PR **into** `master`", from a branch such as `feature/ci-cd`. Your branches start from `master` and merge back into `master`, so both readings name the same PRs. Say so if you meant something else.

📘 **Background:** Three separate workflows usually do this work, one for each event. A `pull_request` workflow runs the checks. A `push` workflow on `master` deploys to Staging. A `workflow_dispatch` (button) or tag workflow deploys to Production. See primer sections 2 and 4.

➡️ Yes, this sentence.

**Answer:**
Yes (I'm hoping GitHub provides a way to see exactly which tests passed and failed from the suite. )

---

❓ **Q2** - **Smallest useful version**: Is the list below the least that delivers the outcome?

1. **PR checks.** A workflow runs on each PR into `master`. The workflow runs lint, the type checks, the build, the unit tests of every package that has a `test` script, the Terraform checks of `scripts/check-infra.js`, and the end-to-end tests. Each part shows up on the PR as its own check.
2. **The merge block.** A ruleset on `master` makes each check required. The ruleset also requires a PR for every change to `master`.
3. **The Staging deploy.** A workflow runs on each push to `master`. The workflow builds the code, runs `terraform apply` in `infra/envs/staging/` with no prompt, and runs `bin/upload-frontend.sh staging`.
4. **The Production deploy.** A workflow, started from the GitHub website, deploys the commit that Staging runs to Production, in the same three steps.
5. **The AWS login.** An OIDC identity provider and IAM roles in AWS let the two deploy workflows sign in, with no AWS keys stored in GitHub.

This round doesn't decide how each part works. For example, the tag or the button for item 4 comes in round 2.

📘 **Background:**

- **Why each part is a separate check:** the PR page lists each job as one check, so a failed e2e run doesn't hide behind a failed lint. See primer section 5.
- **Why the ruleset:** checks alone only inform. Only a ruleset makes GitHub's **Merge** button refuse a red PR. See primer section 5.
- **Why OIDC:** the deploy jobs change AWS, so they need an AWS login. OIDC gives each job keys that expire after about an hour. See primer section 8.

📏 **Scope:** Item 5 adds new AWS resources: one identity provider and one or more IAM roles. They cost nothing. Without item 5, the deploys can't reach AWS, so the smallest useful version needs it.

➡️ Yes, these five parts.

**Answer:**
Yes

---

❓ **Q3** - **Out of scope**: Should this feature leave out every item below, each for a later feature or for never?

1. **A way to go back to an earlier deploy (rollback).** ADR 0009 already prepares for a later rollback feature.
2. **A preview Environment for each PR.** Each PR would get its own copy of the app in AWS.
3. **A Terraform plan posted as a comment on each PR.**
4. **End-to-end tests against Staging or Production.** `cloud-deployment/decisions.md` says why: the e2e fixture deletes every Todo through the API before each test.
5. **More browsers in the e2e run.** The tests stay on WebKit only (`e2e/playwright.config.ts`).
6. **Bots that open PRs to update dependencies,** such as Dependabot or Renovate.
7. **Notifications outside GitHub,** such as Slack. GitHub's own emails stay.
8. **Release notes and a changelog.**
9. **`pnpm check:dev-start` in CI.** `docs/agents/verification.md` already says "CI has no use for a dev server."
10. **Separate AWS accounts for Staging and Production.** ADR 0007 deferred them to a hardening feature.

📘 **Background:** Items 2, 3 and 6 are common GitHub Actions setups. Each one is a separate workflow that a later feature can add without changing this feature's workflows.

➡️ Yes, leave out all ten.

**Answer:**
I want to say yes, but one thing I question, which is the number one: I thought that there would be an automatic way to go back to an earlier deploy if we're using tags to do it. 

---

❓ **Q4** - **Invariants**: Must this feature keep every behavior below as it is? Add or remove items in your answer.

1. **The deploys from your laptop still work.** `pnpm deploy:staging` and `pnpm deploy:prod` (root `package.json`) keep working, as an emergency path when GitHub is down.
2. **`/version.json` still holds the `git describe` value** of the deployed code (`bin/upload-frontend.sh`, ADR 0009). A CI deploy writes the same value that a laptop deploy writes for the same commit.
3. **The e2e tests never touch AWS.** They use DynamoDB Local and the table `tdl-e2e-todos` (`e2e/playwright.config.ts`, ADR 0003).
4. **The Staging Password stays only in the CloudFront KeyValueStore** (ADR 0004). The password goes into no GitHub secret and no workflow file.
5. **Terraform keeps its state in the S3 bucket `to-do-list-tfstate-d9a7bc3a`, with the lock file** (`backend "s3"` in `infra/envs/staging/main.tf` and `infra/envs/prod/main.tf`).
6. **Local work doesn't change.** `pnpm dev`, `pnpm test:e2e`, `pnpm verify` and the root `.env` work as before (`docs/local-development.md`).
7. **The Production table keeps its deletion protection** (`infra/envs/prod/main.tf`, ADR 0007).
8. **The AWS bill stays under the $10 monthly budget** (`infra/account/main.tf`). GitHub-hosted runners are free for a public repo, and OIDC roles cost nothing.

📘 **Background:** A CI job runs on a fresh machine with no `.env` file (primer section 3). Today `api/package.json` runs `db:reset` with `node --env-file=../.env`, and Node stops with an error when that file is missing. So item 6 forces the CI job to create its own `.env`, not to change how the local scripts read it. A later round asks how.

➡️ Yes, keep all eight.

**Answer:**
Yes

---

❓ **Q5** - **Extra rounds**: Should the session run both extra rounds below?

- **Scenarios round: yes.** This feature has behavior that a builder would otherwise decide alone, and that you would care about. Examples: a Staging deploy fails halfway; two merges land a minute apart; somebody promotes while a Staging deploy still runs; the Production deploy fails after `terraform apply` but before the upload.
- **Prior art question: yes, short.** No workflow exists yet, so the workflows are the first of their kind. But the workflows call existing code: the `deploy:*` scripts, `bin/upload-frontend.sh`, `scripts/check-infra.js`, `bin/setup-local-deps.sh` and the e2e run. The question settles what the workflows reuse from that code and what they don't.

📘 **Background:** A deploy pipeline fails in more ways than a page does, and each failure leaves AWS in some state. The scenarios round decides what you see in GitHub for each failure, and what state Staging and Production are left in.

➡️ Yes, run both.

**Answer:**
Yes

---
