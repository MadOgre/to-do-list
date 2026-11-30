# Round 7 questions: the shared understanding

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

This is the last round. `decisions.md` holds every detail. The summary below gives the main points only.

---

❓ **Q1** - **The shared-understanding summary**: Read the summary. Q3 asks you to confirm it.

**The outcome.** Every PR into `master` shows six PR Checks: `lint`, `typecheck`, `build`, `unit-tests`, `terraform` and `e2e`. GitHub refuses the merge until all six pass on the newest push, and the branch is up to date with `master`. Nobody can bypass the rule, you included, and the only merge method is a merge commit. A failing test shows as an annotation, and a failing e2e run leaves its report as an artifact for 14 days.

**The Staging deploy.** Each merge starts one Staging deploy, which runs the unchanged `pnpm deploy:staging` with no Terraform prompt. Only one Staging deploy runs at a time, and the newest waiting one replaces an older waiting one. A re-run of an old deploy skips itself when `master` has moved on. A failure shows as a red run and an email. Nothing goes back automatically.

**Promote and Rollback.** A "Promote" button in the Actions tab has a drop-down with three choices: "Staging's commit", "One release back" and "The tag below", plus a text field for the tag. Each choice rebuilds the commit and runs `pnpm deploy:prod`. A Promote of a commit with no Production Tag creates a tag such as `prod-2026-12-03-1`, with the UTC date. The workflow pushes the tag only after the deploy passes. A Rollback creates no tag. "One release back" reads what Production runs from its public `/version.json`. Every unclear case refuses before it reaches AWS.

**AWS and GitHub setup.** `infra/account/` gets an OIDC identity provider and two roles, one for each Environment. Each role's policy lists the services that Terraform uses. Each role trusts only jobs from this repo in the matching GitHub environment, `staging` or `production`. Both environments allow only `master`. You run the first-time setup from a doc: `terraform apply` in `infra/account/`, the two environments with their `AWS_ROLE_ARN` variable, then the ruleset JSON. No AWS key lives in GitHub.

**The laptop.** `pnpm deploy:prod` gets the guard from ADR 0007. The guard refuses uncommitted changes, untracked files, a commit that isn't part of `origin/master`, and a failed fetch. `pnpm deploy:staging` stays without a guard. `CLAUDE.md` adds `gh workflow run`, `gh run rerun`, a tag push and `gh pr merge` to the commands that wait for your yes.

**Deferred.** A check that lists every test. The ruleset in Terraform. A fully automatic rollback. `actionlint`. Round 1 also left out: preview Environments, Terraform plans as PR comments, e2e against the cloud, more browsers, dependency bots, notifications outside GitHub, release notes, `pnpm check:dev-start` in CI, and separate AWS accounts.

**The invariants.** The laptop deploys still work. `/version.json` keeps the `git describe` value. The e2e tests never touch AWS. The Staging Password stays only in the KeyValueStore. Terraform keeps its S3 state and lock. Local work doesn't change. The Production table keeps its deletion protection. The bill stays under $10 a month.

➡️ Nothing to answer here. Q3 asks for the confirmation.

**Answer:**
Yes

---

❓ **Q2** - **ADR candidates**: Which of these decisions should get an ADR?

An ADR records a decision that is hard to reverse, surprising without context, and the result of a real trade-off.

1. **Production deploys through a "Promote" button that rebuilds Staging's commit. Tags are a record, not the trigger.** The rejected options were an approval gate in the Staging run and a tag that starts the deploy. A reader who expects "push a tag to release" will be surprised. Undoing this would change how every release starts, and what a Production Tag means.
2. **"One release back" reads what Production runs from the public `/version.json`.** This builds on ADR 0009, and makes that file a working part of the deploy, not only a record. Undoing this would make "One release back" depend on GitHub's run history, which doesn't see a laptop deploy.
3. **CI signs in to AWS through OIDC roles in `infra/account/`, with a policy that lists Terraform's services.** The rejected options were stored AWS keys, `AdministratorAccess`, and roles inside each Environment's own state. Undoing this would mean new AWS roles or keys, and a new trust setup for every deploy workflow.
4. **The ruleset on `master` has no bypass, requires up-to-date branches and allows only merge commits.** The JSON lives in the repo, and you apply the JSON by hand. A reader may wonder why the admin can't merge a red PR: an agent with your `gh` login could merge it too. Undoing this would reopen the way for unchecked code on `master`.

ADR 0007 says "The CI feature adds the guard." Its Consequences line gets a short note that points to this feature, the same way ADR 0002 got its update notes. That note is not a new ADR.

➡️ Write ADRs 1, 3 and 4. Number 2 goes into ADR 1 as a consequence, because it serves the Promote button.

**Answer:**
Yes

---

❓ **Q3** - **The confirmation**: Is this the shared understanding?

➡️ Yes.

**Answer:**
Yes

---
