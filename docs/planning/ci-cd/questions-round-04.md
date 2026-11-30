# Round 4 questions: the rollback form, the setup, prior art and the rules

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

The glossary has two new terms from round 3: **Production Tag** and **Rollback**.

---

❓ **Q1** - **A drop-down for the Rollback**: In round 3 you preferred a drop-down to a text field. Should the Promote form have one drop-down, "What to deploy", with two fixed choices (option A below)?

A fact first: a GitHub drop-down field (an input of type `choice`) takes a fixed list that is written in the workflow file. GitHub can't fill the list from the repo's tags when you open the form. So a drop-down of all Production Tags isn't possible as such.

- **A. Two fixed choices.**
  - **"Staging's commit"** (the default) promotes the commit that Staging runs.
  - **"One release back"** deploys the Production Tag just before the tag of the commit that Production runs now. A second click on "One release back" goes one more release back, and so on.
  - Production's current commit comes from the last successful Production deploy, a Promote or a Rollback.
- **B. Option A, plus a third choice for any tag.** The third choice, "The tag below", uses a text field under the drop-down. The workflow ignores the text field for the other two choices.
- **C. A text field only.** An empty field promotes Staging's commit. A Production Tag in the field starts a Rollback. When the tag doesn't exist, the run fails, and its summary lists the 10 newest Production Tags.
- **D. A drop-down that lists every Production Tag.** After each Promote, the workflow would rewrite its own file with the new list and push the file to `master`. The ruleset from round 2 blocks every direct push to `master`, with no bypass. So option D can't work without a bypass.

📘 **Background:** Primer section 15, "A form". A form can mix field types. In option B, both the drop-down and the text field show at all times, because a GitHub form can't hide a field.

➡️ Yes, option A.

**Answer:**
I like option B

---

❓ **Q2** - **Setting up the GitHub environments**: Should the GitHub environments `staging` and `production` be set up the same way as the ruleset: by commands in a doc, which you run?

The setup has three parts:

1. **Create both environments,** each with the rule "deployment branches: `master` only".
2. **Give each environment one variable, `AWS_ROLE_ARN`,** with the ARN of its CI role from `infra/account/`. The deploy workflows read `${{ vars.AWS_ROLE_ARN }}`. The ARN isn't a secret, so it is a variable, not a secret.
3. **Apply the ruleset** from round 2.

A doc lists the `gh api` commands for all three parts, and the order of the whole first-time setup. You run the commands, after `terraform apply` in `infra/account/`. Claude runs none of them without your yes.

📘 **Background:** Primer sections 6 and 7. A GitHub environment, like a ruleset, lives in GitHub's settings, not in the repo. Without the variable, the role's ARN would sit in the workflow files, which a public repo shows to everyone. An AWS account ID isn't a secret, but it doesn't need to be in the repo.

➡️ Yes, commands in a doc, which you run.

**Answer:**
Yes

---

❓ **Q3** - **Prior art**: Should the new parts reuse the existing code as in the table below?

| New part | Closest existing code | What to copy | What not to copy |
| --- | --- | --- | --- |
| Staging deploy job | `pnpm deploy:staging` (root `package.json`) | Run the same script, so the laptop and CI deploy in exactly the same way. The job sets `TF_CLI_ARGS_apply=-auto-approve` and `TF_INPUT=0`, so `terraform apply` doesn't ask for `yes`. | No copy of the three steps into the workflow file. |
| Promote job | `pnpm deploy:prod` (root `package.json`), with the new guard | The same as the Staging deploy job: the same script, with the same two variables. The guard runs inside the script. | No second guard in the workflow file. |
| Machine setup for the `e2e` job | `bin/setup-local-deps.sh` | Run the script. It installs only what is missing: the runner already has Java, and the script downloads DynamoDB Local and WebKit. A GitHub runner allows `sudo` with no password, so the apt step works. | Nothing to leave out. |
| `.env` in CI | `.env.example` | Copy the file to `.env` before the jobs that read it. `DATABASE=local` is the value the e2e run needs, and the e2e config sets its own table. | No change to how the local scripts read `.env` (invariant 6). |
| The `terraform` check | `scripts/check-infra.js` | Run the script. The job fetches the full history and creates a local `master` from `origin/master`, as the script's own error message asks. | No path filter on the job: a required check must run on every PR. |
| `git describe` in a deploy | `bin/upload-frontend.sh` | Nothing changes in the script. The deploy jobs check out the full history with the tags (`fetch-depth: 0`), so `git describe --tags` finds the newest tag. | No `version.json` written by the workflow itself. |
| OIDC provider and roles | `infra/account/main.tf` (the budget) | Its layout: the provider block, the S3 backend, plain resources, a short comment on each. | The `alert_email` variable and the `terraform.tfvars` file: the roles need no private value. |
| First-time setup doc | The Staging Password commands in `docs/local-development.md` | One numbered step per command, with what the command does and how to check the result. | Nothing to leave out. |

📘 **Background:**

- `TF_CLI_ARGS_apply` is a Terraform feature: Terraform adds its value to every `terraform apply` command. `TF_INPUT=0` makes Terraform fail, rather than wait, when it would ask a question. With the two variables, CI runs the unchanged `pnpm deploy:*` scripts. That isn't a workaround: the variables are Terraform's documented way to run in automation.
- `actions/checkout` fetches only one commit and no tags by default. `fetch-depth: 0` fetches the whole history with the tags.

➡️ Yes, reuse as in the table.

**Answer:**
As recommended

---

❓ **Q4** - **Rules**: The settled design makes the behaviors below true. Is each rule right, and is any rule missing?

**PR Checks and merges**

1. Each PR into `master` starts six checks: `lint`, `typecheck`, `build`, `unit-tests`, `terraform` and `e2e`. A new push to the PR starts all six again. Why: each part shows its own result.
2. A new push to a PR cancels the PR's checks that still run, and starts new ones. Why: the old results no longer describe the PR, and the new run comes sooner.
3. GitHub merges a PR only when all six checks pass on the newest push, and the branch is up to date with `master`. Nobody can bypass the rule, and the only merge method is a merge commit. Why: only checked code lands on `master`.
4. The `terraform` check passes with "No changes in infra/" when the PR changes nothing in `infra/`. Why: a required check must report on every PR.
5. Each failing unit test and each failing e2e test shows as an annotation on the run's page and in the PR's **Files changed** tab. Why: the developer sees which test failed without searching the log.
6. A failing `e2e` job uploads Playwright's report, traces and screenshots as an artifact. A passing `e2e` job uploads nothing. Why: the files help only with a failure.
7. The `e2e` job never reaches AWS, and has no AWS login. Why: invariant 3.

**The Staging deploy**

8. Each push to `master` starts one Staging deploy: `pnpm deploy:staging`, with no prompt. Why: Staging always runs the newest `master`.
9. Only one Staging deploy runs at a time. A new merge waits for the running deploy. When a third merge arrives, GitHub cancels the waiting second deploy, and only the newest waits. Why: Terraform's lock would fail the second deploy, and only the newest `master` matters for Staging.
10. A failed Staging deploy shows as a red run in the Actions tab, and GitHub emails the developer. Nothing goes back automatically. Why: an automatic rollback is deferred.

**Promote and Rollback**

11. "Staging's commit" deploys the commit of the last successful Staging deploy, even when a newer Staging deploy still runs. Why: only a commit that reached Staging successfully goes to Production.
12. "One release back" deploys the Production Tag just before the tag of the commit that Production runs now. Why: repeated clicks walk back one release at a time.
13. Each Promote and each Rollback runs `pnpm deploy:prod`, so the guard checks that the commit is part of `origin/master`. Why: one rule for the laptop and CI.
14. Only one Production deploy runs at a time, and a second one waits. GitHub keeps only one waiting run: a third click while the second waits cancels the second. The run page shows the cancelled run as "Cancelled". Why: Terraform's lock would fail a second deploy at once, and the newest click is the one that counts.
15. A successful Promote creates the next Production Tag on its commit, and pushes the tag. A failed Promote creates no tag. Why: a tag marks only a commit that Production really ran.
16. A Rollback creates no tag. Why: the commit already has its Production Tag.
17. The deploy workflows run only from `master`. A run of the button from another branch fails before it reaches AWS. Why: a changed workflow file on a branch can't deploy.

**The laptop**

18. `pnpm deploy:prod` refuses to start when the working folder has uncommitted changes, or when the commit isn't part of `origin/master`. The refusal names the reason, and changes nothing in AWS. Why: only reviewed code reaches Production.
19. `pnpm deploy:staging` has no guard. Why: ADR 0007 asks for the guard on `pnpm deploy:prod` only, and a laptop deploy of a branch to Staging stays a way to try a change online.

📘 **Background:** Rule 2 uses `concurrency` with `cancel-in-progress: true`. Rules 9 and 14 use `concurrency` without it (primer section 9). The next round gives each rule one to three concrete cases with exact results, for example what a Promote does when no Staging deploy ever succeeded.

➡️ Yes, these rules are right and complete.

**Answer:**
Yes

---
