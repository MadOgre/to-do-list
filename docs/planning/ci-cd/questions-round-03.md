# Round 3 questions: Promote, rollback and the deploys

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

The primer has two new sections for this round: 15 (the Run workflow button) and 16 (Terraform in a workflow).

The glossary has two new terms from round 2, under "Delivery": **PR Checks** and **Promote**. The questions below use them.

---

❓ **Q1** - **Rollback through the Promote button**: Should this feature include a manual rollback, as an optional "tag" field on the Promote button's form?

- **The field is empty:** the button promotes the commit that Staging runs, as decided in round 2.
- **The field holds a Production tag,** such as `prod-2026-12-01-1`: the button deploys that tag's commit to Production again. The button refuses any text that isn't an existing Production tag.
- **A rollback creates no new tag.** The commit already has its Production tag. A second tag on the same commit would make `/version.json` unclear, because `git describe` would have two names to choose from. The deploy history of the GitHub environment `production` records the rollback (primer section 7).
- **Staging doesn't change.** After a rollback, Staging still runs the newer commit. The next Promote with an empty field deploys that newer commit to Production again.

📘 **Background:** Primer section 15 explains the form. The rollback needs no second workflow: the same steps deploy a different commit. A tag stays on its commit forever, so every Production release stays deployable, also after the 30-day limit on **Re-run jobs**.

📏 **Scope:** The field adds one form input, one check that the tag exists, and one branch in the workflow.
   **Now:** a rollback is one click plus a tag name, with no laptop step.
   **Follow-up:** the same field, added later at the same cost. Until then, a rollback is `git checkout <tag>` and `pnpm deploy:prod` on the laptop. The round 2 guard allows that, because a Production tag's commit is part of `origin/master`.

➡️ Yes, include the field now.

**Answer:**
It's unclear from the question whether this field is a dropdown or a text field. I would probably prefer a dropdown. 

---

❓ **Q2** - **Rebuild or reuse Staging's files**: Should every Promote build the commit again from the source, rather than reuse the files that the Staging deploy built?

- **A. Reuse Staging's files when they exist, rebuild otherwise.** A Promote with an empty field downloads the artifact of Staging's run. A rollback to a tag older than 90 days must rebuild, because GitHub deletes artifacts after 90 days in a public repo. Two paths to test.
- **B. Always rebuild.** Every Promote checks out the commit and runs `pnpm install --frozen-lockfile` and `pnpm build`. One path, which works for every tag of any age.
- **C. Always reuse.** A rollback to a tag older than 90 days fails.

📘 **Background:**

- Primer section 15, "Files from another run".
- The build has no Environment-specific settings (ADR 0005), so Staging and Production can use the same files.
- `pnpm-lock.yaml` pins every package version, and `--frozen-lockfile` refuses any change. So a rebuild of the same commit gives the same code. The one thing that can differ is the Node version: `engines` in the root `package.json` says `^26.13.0`, so a later run may get a newer Node 26.
- Terraform zips `api/dist/` itself (`data.archive_file.api` in `infra/modules/app/main.tf`). When the zip's content is the same, Terraform doesn't update the Lambda.

➡️ Yes, option B.

**Answer:**
As recommended

---

❓ **Q3** - **The Production tag's format**: Should each Promote tag its commit `prod-<date>-<number>`, such as `prod-2026-12-01-1`, where the number counts the Promotes of that day?

- **A. `prod-2026-12-01-1`.** The workflow makes the name by itself. The name says when the release happened.
- **B. A version that you type, such as `v1.4.0`.** The form gets a required "version" field for a normal Promote. You decide what counts as a major, minor or patch change.
- **C. A counter, such as `prod-17`.** The workflow adds one to the highest existing number.

What the tag changes elsewhere: `bin/upload-frontend.sh` writes `git describe --tags` into `/version.json` (ADR 0009). After the first Production tag, Staging's `/version.json` shows a value such as `prod-2026-12-01-1-3-gab12cd3`. That value means "3 commits after the Production release of 1 December, at commit `ab12cd3`".

📘 **Background:** Version numbers such as `v1.4.0` (semantic versioning) tell other programs whether an update can break them. A web app that only you deploy has no such users, so a date often says more.

➡️ Yes, option A.

**Answer:**
As recommended

---

❓ **Q4** - **A second click for Production**: Should the GitHub environment `production` have no required reviewer, so that one click on **Run workflow** is enough?

- **A. No required reviewer.** The Promote button is the deliberate act. The environment only allows runs from `master`.
- **B. A required reviewer: you.** After **Run workflow**, the run waits until you click **Approve and deploy** as well.

Both options give the environments `staging` and `production` the rule "deployment branches: `master` only". The rule stops a run of a changed workflow file from a feature branch (primer section 15).

📘 **Background:** Primer section 7. A required reviewer protects against somebody else who can press the button. Only you have write access to this repo. A second click doesn't stop Claude Code either: GitHub's API can approve a waiting deploy, and Claude Code uses your `gh` login. Q5 handles Claude Code.

➡️ Yes, option A.

**Answer:**
As recommended

---

❓ **Q5** - **Claude Code and the deploy buttons**: Should the project's `CLAUDE.md` add the deploy workflows to the commands that wait for your yes?

The "AWS and Terraform" section of `CLAUDE.md` lists the commands that wait for your yes today: `pnpm deploy:staging`, `pnpm deploy:prod`, `terraform apply` and others. The new line would add: `gh workflow run` of a deploy workflow, `gh run rerun` of a deploy run, and a push of a Production tag. A merge of a PR also deploys Staging, so `gh pr merge` waits for your yes too.

📘 **Background:** Primer section 15, "The command line". Your global rules already say that every change to an online account waits for your yes. The new line names the GitHub commands that change AWS, so no agent has to work that out.

➡️ Yes, add the line.

**Answer:**
As recommended

---

❓ **Q6** - **Terraform's question in CI**: Should both deploy workflows run `terraform apply -auto-approve`, with no pause to read the plan?

- **A. `-auto-approve` for both Environments.** The plan prints in the job's log. You reviewed each infra change in its PR, and the change ran on Staging before any Promote.
- **B. `-auto-approve` for Staging, plan-pause-apply for Production.** A Promote that changes infra stops after the plan, and waits for your approval. A Promote with no infra change still waits, unless the workflow skips the pause when the plan is empty.
- **C. Plan-pause-apply for both.**

📘 **Background:** Primer section 16 explains both patterns. Today, on the laptop, `terraform apply` asks for `yes` only when the plan has changes.

➡️ Yes, option A.

**Answer:**
As recommended

---

❓ **Q7** - **No second test run before the Staging deploy**: Should the Staging deploy skip the PR Checks, and only build and deploy?

The "up to date" rule from round 2 means that each PR's checks ran on the PR's code merged with the newest `master`. So the code that lands on `master` is the code that the PR Checks passed. A second run would test the same code again, and delay Staging by the time of one e2e run.

📘 **Background:** A common pattern runs the checks again after each merge, as a safety net for repos without the "up to date" rule. A deploy workflow can reuse another workflow's jobs with `uses: ./.github/workflows/<file>.yml`. That reuse is called a **reusable workflow**.

➡️ Yes, build and deploy only.

**Answer:**
As recommended

---

❓ **Q8** - **How a PR merges**: Should the ruleset allow only merge commits, as the repo uses today?

The recent history shows merge commits, such as `38a6c8b Merge pull request #13 from MadOgre/refactor/cloudfront-site-gate`. The options:

- **A. Merge commits only.** Every commit of the branch lands on `master`, plus one merge commit. The history stays as it is today.
- **B. Squash only.** The whole branch becomes one commit on `master`. The branch's single commits stay only on the PR page.
- **C. Any method.** GitHub's merge button offers all three: merge, squash and rebase.

📘 **Background:** A ruleset can limit which of GitHub's three merge methods the **Merge** button offers. The PR Checks pass for the same code in each method.

➡️ Yes, option A.

**Answer:**
As recommended

---
