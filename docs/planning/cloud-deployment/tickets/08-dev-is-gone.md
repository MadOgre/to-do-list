# 08 - Dev is gone

**Status:** done
**Blocked by:** 04, 07, 09
**Model:** sonnet
**Skills:** `signing-in-to-aws` for an expired AWS session before `terraform destroy`
**Pattern:** first of its kind, confirmed by `infra/CLAUDE.md`, whose table lists `envs/dev/` as the only environment configuration so far: no earlier change removed a configuration.

## What to build

Staging is the only cloud Environment. After the developer's yes, `terraform destroy` runs in `infra/envs/dev/`. The destroy deletes `tdl-dev-todos` and every Todo in it. Then `infra/envs/dev/` and the root `deploy:dev` go away. Every doc that names dev as an Environment changes to Staging: `infra/CLAUDE.md`, `docs/local-development.md`, `docs/structure.md`, `api/CLAUDE.md` and any other doc that names `deploy:dev` or `envs/dev`.

This ticket also runs the spec's whole closing manual check once more, so that nothing broke in a later ticket.

## Seam under test

Seam 1: a manual check on real AWS. Each step that changes AWS waits for the developer's yes.

## Do not

- Don't copy the dev Todos to Staging.
- Don't destroy dev before the closing check's steps 1 to 16 pass.
- Don't edit dev's configuration before the destroy: `basic_auth_enabled` defaults to `true`, so the destroy works as it is.
- Don't change the state bucket `to-do-list-tfstate-d9a7bc3a` or the budget (invariants 6 and 7).

## Testing acceptance criteria

### Rules 19 and 20: the check can be turned off, and dev is gone

- [x] **Dev is gone**: given you run `pnpm deploy:dev` after the last step; then pnpm says that the script `deploy:dev` doesn't exist.

## Acceptance criteria

- [x] The spec's whole closing manual check passes, steps 1 to 17, written out with the project's real values. The builder writes the checklist here, from the spec's Testing Decisions. Each step changes AWS only after the developer's yes. The developer checks the rules that need an expired AWS session (rules 11 and 17) only if the session expires during the check.
- [x] `terraform destroy` in `infra/envs/dev/` runs only after the developer's yes, and removes every dev resource.
- [x] No doc names `deploy:dev`, `envs/dev` or `DATABASE=dev`, except the history in `docs/planning/` and the ADRs.
- [x] The full checks of `docs/agents/verification.md` pass: `pnpm verify` and `pnpm check:dev-start`.

## Notes

Base: 7baa8911aefaa7685b47a5ca29f867aefa5035ab

The closing manual check, as the developer ran it (site `https://todos-staging.msemko.com`, bucket `tdl-staging-site-8d94686c17dbd51c5416444f32`, `<password>` is the developer's Staging Password). All 17 steps passed.

1. `aws login`, if `aws sts get-caller-identity` fails.
2. `pnpm deploy:staging`, then `yes` if Terraform asks. The deploy ends with `Staging: https://todos-staging.msemko.com`.
3. A new private window on `https://todos-staging.msemko.com/` shows the "Staging" sign-in box.
4. Skipped: the password was already in the store.
5. `me` and `<password>` show the Home Page.
6. Add "Buy milk", complete it, press "Clear Completed". Each change works, with no second sign-in box.
7. `/anything` shows the NotFound Page. F5 on `/` shows the Home Page.
8. `/assets/missing.js` gives 403.
9. `curl -i https://todos-staging.msemko.com/api/todos` gives 401 with "Staging needs a password.".
10. `curl -i -u 'me:<password>' -X DELETE .../api/todos` gives 400 with `invalid_query`. `curl -i -u 'me:<password>' .../api/nope` gives 404 with `{"message":"Not Found"}`.
11. `https://tdl-staging-site-8d94686c17dbd51c5416444f32.s3.amazonaws.com/index.html` gives 403, "Access Denied".
12. A new password while a tab is open: the sign-in box shows, and the change goes through with the new password. The old password goes back.
13. A changed heading deploys, and shows after 5 minutes. The revert deploys too.
14. `pnpm deploy:staging` with `no` prints "Apply cancelled.", and uploads nothing.
15. `pnpm seed:staging` with `y` stops. With `yes`, it prints "Deleted N Todos. Wrote 6 Todos.", and the site shows the six Demo Todos.
16. `DATABASE=staging TODOS_TABLE=tdl-staging-todos pnpm dev` shows Staging's Todos on `http://localhost:9000`.
17. `terraform -chdir=infra/envs/dev plan -destroy -lock=false` showed 16 to destroy. `terraform -chdir=infra/envs/dev destroy` ran after the developer's `yes`. `rm -rf infra/envs/dev`. `pnpm deploy:dev` says the script doesn't exist.

Review (no fix round needed; reports in `reviews/08/`):
- Standards: no findings.
- Settled at the close: Spec F1. The builder wrote the closing check only in its report. The orchestrator wrote the checklist above, with the developer's results.
- Deferred: 0.
- Checks: after the destroy, `tdl-dev-todos` and `tdl-dev-api` are gone from AWS, and the staging plan shows "No changes". `pnpm verify` and `pnpm check:dev-start` passed.
- The builder tried `pnpm deploy:dev` before the destroy, and the safety check denied the call. Nothing ran.
