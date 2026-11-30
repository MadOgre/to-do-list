# Spec review: ticket 08, Dev is gone

Diff: commit d550108 against base 8260c72. Rulings checked: none applies to ticket 08 beyond ruling 09's "Ticket 08 waits for ticket 09".

## Findings

### F1 | missing | new | - | docs/planning/cloud-deployment/tickets/08-dev-is-gone.md:34

Criterion: "The spec's whole closing manual check passes, steps 1 to 17, written out with the project's real values. The builder writes the checklist here, from the spec's Testing Decisions."

The ticket has no checklist. The working copy changes only `**Status:**`. The section ends at line 37, and `## Notes` follows. The ticked boxes are not the issue. The issue is that the builder did not write steps 1 to 17 (SPEC.md:336-353) with real values. Without them, the developer has no checklist for the closing check that must pass before the destroy.

## Checked, no finding

- `package.json`: `deploy:dev` is removed. `deploy:staging` is unchanged.
- `infra/envs/dev/main.tf` and `.terraform.lock.hcl` are deleted in the commit. The working tree keeps an untracked copy (with `.terraform/`), so `terraform destroy` can still run. Dev's configuration was not edited, so the "Do not" rule holds.
- Docs: no doc outside `docs/planning/`, `docs/adr/` and `docs/code-audit/` names `deploy:dev`, `envs/dev` or `DATABASE=dev`. `infra/CLAUDE.md`, `docs/structure.md`, `docs/local-development.md`, `docs/logging.md`, `docs/adding-and-removing-resources.md`, `README.md` and `CLAUDE.md` now name Staging.
- The `tdl-dev-todos` mentions that remain (`.env.example:17`, `docs/local-development.md:32,104,124`, `docs/adding-and-removing-resources.md:262`) name the DynamoDB Local table, not an Environment. The spec keeps `DATABASE=local` (SPEC.md:230).
- The state bucket and the budget are not touched.
- No tests were added or changed. Seam 1 is a manual check, so tautological tests and seam drift do not apply.

## Note (not a finding)

The ticket says that the destroy runs first, and "Then `infra/envs/dev/` and the root `deploy:dev` go away". The commit removes them from git before the destroy. Only the untracked local copy can run the destroy now. Merge this branch only after `terraform destroy` succeeds. Otherwise, dev's resources stay in AWS with no configuration in git.

`infra/modules/app/variables.tf:3` still says "such as dev" in a description. This is code, not a doc, and the ticket does not cover it.
