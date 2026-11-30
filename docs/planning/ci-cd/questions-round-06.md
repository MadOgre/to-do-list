# Round 6 questions: the gaps and the builder's discretion

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

The primer has one new section for this round: 17 (small settings with big effects).

---

❓ **Q1** - **A Promote of a commit that already has a Production Tag**: Should a Promote of such a commit deploy the commit, and create no new tag?

You found this case in the chat in round 5. The steps:

1. You promote `d4d4d4d`, and it gets `prod-2026-12-03-2`.
2. You roll back to `prod-2026-12-03-1`.
3. You click Promote with "Staging's commit". Staging still runs `d4d4d4d`.

| Case | Given | Then |
| --- | --- | --- |
| Promote after a Rollback | Production runs `prod-2026-12-03-1`. Staging runs `d4d4d4d`, which has `prod-2026-12-03-2` | Promote deploys `d4d4d4d`, and creates no new tag. `/version.json` shows `prod-2026-12-03-2`. |

📘 **Background:** A second tag on `d4d4d4d` would give `git describe` two names for one commit. Then `/version.json` could show either name. Rule 11 still refuses when Production already runs `d4d4d4d`.

➡️ Yes, deploy, and create no new tag.

**Answer:**
Yes

---

❓ **Q2** - **A re-run of an old Staging deploy**: Should an old Staging deploy refuse to deploy when `master` has moved on?

The case: the Staging deploy for `c3c3c3c` failed. Then `d4d4d4d` merged and deployed. Later, you click **Re-run jobs** on the old `c3c3c3c` run. A re-run uses the old commit (primer section 13). Without a check, Staging goes back to `c3c3c3c`, older than `master`.

| Case | Given | Then |
| --- | --- | --- |
| Re-run of an old run | `master` is `d4d4d4d`. You re-run the failed Staging deploy for `c3c3c3c` | The run passes with nothing deployed. Its summary says: "Skipped: master is now d4d4d4d, and its own deploy covers c3c3c3c." |
| Re-run of the newest run | `master` is `c3c3c3c`. You re-run its failed Staging deploy | The run deploys `c3c3c3c`, as in round 5, Q3. |

📘 **Background:** The check compares the run's commit with `origin/master` when the job starts. Rule 11's lookup of "the last successful Staging deploy" ignores a skipped run, because the skipped run deployed nothing. So "Staging's commit" stays `d4d4d4d`.

➡️ Yes, skip the deploy, and pass.

**Answer:**
Yes

---

❓ **Q3** - **Builder's discretion**: The builder decides these alone, with the values below. Do you want to set any of them yourself?

- **Workflow file names:** `.github/workflows/pr-checks.yml`, `.github/workflows/deploy-staging.yml` and `.github/workflows/promote.yml`.
- **Run titles in the Actions tab (`run-name:`):** "Deploy Staging: `<short commit>`", and "Promote: `<choice>`", such as "Promote: One release back".
- **Action versions:** each action by its major version tag, such as `actions/checkout@v5`. Only actions from GitHub, AWS, HashiCorp and pnpm. No other third-party action.
- **Node, pnpm and Terraform versions:** Node from `engines` in the root `package.json`, pnpm from `packageManager`, and the same Terraform version that `terraform version` shows on your laptop.
- **Token permissions:** `contents: read` for every job. `id-token: write` only in the two deploy jobs. `contents: write` only in the Promote job, for the tag push.
- **Timeouts:** 15 minutes for each PR check, and 30 minutes for each deploy.
- **The Production Tag:** an annotated tag, with the message "Promoted by run `<run number>`: `<run URL>`", made as `github-actions[bot]`.
- **The Promote run's summary:** the choice, the commit, the tag, and the link `https://todos.msemko.com`.
- **The docs:** a new `docs/ci-cd.md` holds the first-time setup, the commands and how the three workflows work. `docs/agents/verification.md`, `docs/local-development.md`, `docs/structure.md`, the project `CLAUDE.md` and `infra/CLAUDE.md` get the lines that the change touches.
- **No linter for the workflow files.** `actionlint` checks workflow files for mistakes, but it is a new tool. A later feature can add it to the `lint` check.

Everything else, the builder decides alone.

📘 **Background:** Primer section 17 explains permissions, timeouts, action versions and annotated tags.

➡️ Yes, keep all ten values.

**Answer:**
Yes

---
