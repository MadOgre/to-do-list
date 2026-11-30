# 08 - Dev is gone

**Status:** todo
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

- [ ] **Dev is gone**: given you run `pnpm deploy:dev` after the last step; then pnpm says that the script `deploy:dev` doesn't exist.

## Acceptance criteria

- [ ] The spec's whole closing manual check passes, steps 1 to 17, written out with the project's real values. The builder writes the checklist here, from the spec's Testing Decisions. Each step changes AWS only after the developer's yes. The developer checks the rules that need an expired AWS session (rules 11 and 17) only if the session expires during the check.
- [ ] `terraform destroy` in `infra/envs/dev/` runs only after the developer's yes, and removes every dev resource.
- [ ] No doc names `deploy:dev`, `envs/dev` or `DATABASE=dev`, except the history in `docs/planning/` and the ADRs.
- [ ] The full checks of `docs/agents/verification.md` pass: `pnpm verify` and `pnpm check:dev-start`.

## Notes

(Empty. `/forge:implement` adds notes here.)
