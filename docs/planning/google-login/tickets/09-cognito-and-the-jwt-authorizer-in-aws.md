# 09 - Cognito and the JWT authorizer in AWS

**Status:** done
**Blocked by:** 08
**Model:** opus
**Skills:** None
**Pattern:** Cognito: first of its kind, confirmed by the spec's Prior Art, in one new file such as `infra/modules/app/cognito.tf`. Its custom domain copies `infra/modules/app/domain.tf`: copy the ACM certificate, its validation and the Route 53 record. The JWT authorizer: `aws_apigatewayv2_route.api` in `infra/modules/app/main.tf`: copy how it generates one route from each entry of `api/routes.json`, and put the authorizer on each one. The deploy roles: `local.deploy_policy` in `infra/account/main.tf`: copy its statements, and add `cognito-idp`, `ssm`, `wafv2` and `pricingplanmanager`. The deploy scripts: the root `package.json`'s `deploy:staging` and `deploy:prod`, and `bin/upload-frontend.sh`: copy how they read the Terraform outputs. Don't copy: the password store's output.

## What to build

A person signs in with Google on Staging and on Production, and API Gateway refuses every todos request without a valid access token.

**Cognito, for each Environment.** One user pool, one app client and one custom domain. Google is the only identity provider. Self sign-up with a password is off. The Google identity provider maps Google's `email` and `name` into Cognito's `email` and `name` attributes. The token lifetimes are Cognito's defaults: 1 hour for the access token and the ID token, 30 days for the refresh token.

- The Google client ID, the scopes and the attribute mapping live in the Terraform code. Terraform reads the Google client secret from a `SecureString` parameter in Parameter Store, with a data source.
- The custom domains are `auth.todos.msemko.com` for Production and `auth.todos-staging.msemko.com` for Staging, each with an ACM certificate and a Route 53 record.
- Production's app client allows the callback URL `https://todos.msemko.com/auth/callback` and the sign-out URL `https://todos.msemko.com/sign-in`. Staging's app client allows `https://todos-staging.msemko.com/auth/callback` and `https://todos-staging.msemko.com/sign-in`, and also `http://localhost:9000/auth/callback` and `http://localhost:9000/sign-in`.
- Production's user pool has deletion protection on. Staging's user pool has it off.
- Each new resource's name starts with the module's `local.prefix`, such as `tdl-staging-users`.

**The JWT authorizer.** API Gateway's JWT authorizer checks the access token on every route that Terraform generates from the route list. It uses the user pool's issuer URL and the app client's client ID.

**The deploy.** `pnpm deploy:staging` and `pnpm deploy:prod` build the API, run `terraform apply`, then build the React front end with Cognito's settings from the Terraform outputs, then upload the React front end. The deploy roles get `cognito-idp`, `ssm` (read of the Google secret parameter), `wafv2` and `pricingplanmanager`. The deploy roles' policy goes live only when the developer applies the account configuration from the laptop (ADR 0011). The developer applies it before the first deploy of this ticket.

**The first-time setup.** Write the details of these steps of the spec's checklist into the docs, as numbered steps:

1. Create the two Google Cloud projects and their OAuth clients. The Staging project stays in Testing mode.
2. Put the two Google client secrets into Parameter Store.
5. Publish the Production Google project.
6. After the first Staging deploy, copy Cognito's values from `terraform output` in the Staging configuration into the gitignored `frontend/.env.local`.

**The cleanup.** The feature's closing checklist has two steps: `pnpm db:reset` locally, and `pnpm seed:staging` after the Staging deploy. Both delete the Demo Owner's Todos with no new code. Production keeps its Demo Owner's Todos.

Every `terraform apply`, deploy and Parameter Store write waits for the developer's yes.

## Seam under test

None in code. The spec's "Verified another way" covers this ticket: the manual checks after a deploy to Staging, and locally where the check says so. `terraform validate` and `terraform plan -lock=false` check the configuration before the deploy.

## Do not

- Don't check the token in Lambda (Rejected Alternatives: "Lambda checks the token with `aws-jwt-verify`").
- Don't use one published Google project for both Environments (Rejected Alternatives: any Google account could sign in to Staging).
- Don't add a third user pool for local development (Rejected Alternatives).
- Don't load Cognito's settings from a runtime `auth-config.json` (Rejected Alternatives).
- Don't change the throttling (Rejected Alternatives). Log retention stays at 14 days, and the throttling stays at rate 10 and burst 20 (Invariant 9).
- Owner safety (ADR 0015): a change that forces Terraform to replace a user pool needs a migration plan first.
- Secrets: the Google client secret never reaches git.
- Production stays open to everyone. Anyone with a Google account can sign in (Invariant 7).
- A request that API Gateway refuses never reaches Lambda. API Gateway's access log records it with its `correlation_id` and status `401` (Invariant 8).
- The monthly cost budget of 10 USD and its alerts stay (Invariant 11).
- The Production table keeps its deletion protection and point-in-time recovery (Invariant 12).

## Testing acceptance criteria

None: the rules of this ticket are "Verified another way". The manual checks are in Acceptance criteria.

## Acceptance criteria

- [x] `terraform fmt -check`, `terraform validate` and `terraform plan -lock=false` pass for the account, Staging and Production configurations.
- [ ] **Rule 2, the real sign-in:** sign in with Google on Staging and locally. The to-do screen shows the developer's list. Verified by a manual check, because Google blocks automated browsers. Local check done. The Staging check moved to ticket 10.
- [ ] **Rule 6, the renewal:** leave the to-do screen open for 65 minutes, then create a Todo. The Todo saves with no sign-in. Verified by a manual check, because the e2e tests use a fake token. Deferred to `docs/planning/observations.md` by the developer.
- [ ] **Rule 9, Cognito's side of "Sign out":** after "Sign out", click "Continue with Google". Google asks which account to use, because Cognito's session ended. Verified by a manual check on Staging. Moved to ticket 10.
- [ ] **Rule 10, API Gateway's `401`:** `curl -i https://todos-staging.msemko.com/api/todos` with no token answers `401`. Verified by a manual check, because API Gateway runs only in AWS. Checked at Staging's API Gateway address. The check through the domain moved to ticket 10.
- [x] The committed `frontend/.env` lists the new Vite variable names in a comment.
- [x] First-time setup steps 1, 2, 5 and 6 are in the docs, with their details.
- [x] The cleanup checklist ran: `pnpm db:reset` locally, and `pnpm seed:staging` after the Staging deploy.
- [x] The infra routing map, `docs/local-development.md` and `docs/ci-cd.md` describe Cognito, the authorizer and the new deploy step.
- [x] `docs/structure.md` lists each new file.
- [x] The commit checks in `docs/agents/verification.md` pass.

## Notes

- Base: 2d8661f89195af05c99a133cd6c24d7952c3ddb2
- Build block: the builder committed the code and the docs as `017b613` (now `966bd05`, after the setup changes were folded in), with no change in AWS. `terraform plan -lock=false` didn't run, because the AWS login session expired. `node scripts/check-infra.js` fails at `terraform -chdir=infra/account init -backend=false` with "No valid credential sources found". The manual checks wait for the developer's setup and deploys. The review didn't run. The developer stopped the run after this ticket. Tickets 10 to 12 wait for this one.
- The builder's steps that wait for the developer: `aws login`; Google setup step 1 and the real `google_client_id` in both envs; Google setup step 2 (the Parameter Store secrets); the 3 plans; the account apply; `pnpm deploy:staging`; `frontend/.env.local`; the manual checks; the cleanup; Google setup step 5; `pnpm deploy:prod`.
- For the next builder: the Staging Password's Basic auth uses the `Authorization` header too, so the Staging checks of rules 2, 6, 9 and 10 work only after ticket 10, or with tickets 09 and 10 deployed together.
- Setup (2026-12-04): the developer created both Google projects and put both secrets into Parameter Store. The client IDs are in `infra/envs/staging/main.tf` and `infra/envs/prod/main.tf`. The plans of the account, Staging and Production pass. The developer applied the account configuration and deployed Staging (9 added, 6 changed). `frontend/.env.local` holds Staging's Cognito values.
- Checked: rule 10 at Staging's API Gateway address (`401`, `{"message":"Unauthorized"}`). Rule 2 locally: the developer signed in with Google, saw the avatar and created a Todo.
- Open: rule 2 on Staging, rule 9 and rule 10 through `https://todos-staging.msemko.com` wait for ticket 10 (the Staging Password). Rule 6 (65 minutes), the cleanup, the review and the close are still to do.
- Review (round 0, `reviews/09/`): Standards 2 `judgment`, Spec 1 `partial`.
- Blocking, fixed: Spec S1. `docs/ci-cd.md` now describes the JWT authorizer, after the Cognito settings. The orchestrator wrote the one-paragraph fix itself, because a builder would cost far more than the edit.
- Non-blocking: Standards S1 (`docs/sign-in-setup.md` numbers its sections 1, 2, 5, 6, 7). The numbers follow the spec's setup checklist on purpose, and ticket 12 adds steps 3 and 4. Standards S2 (long reasoning comments in `cognito.tf`).
- Cleanup on Staging (2026-12-04): `pnpm seed:staging` with `SEED_OWNER_ID` set to the developer's Staging `sub` for that run only. The script deleted 0 Todos and wrote 6. `.env` still sets `SEED_OWNER_ID=e2e-user`.
- Rule 6 (the renewal after 65 minutes): not checked. The developer chose to assume it works, and to check it later. Recorded in `docs/planning/observations.md`.
- Local cleanup (2026-12-04): `SEED_OWNER_ID` in `.env` is now the developer's Staging `sub`. `pnpm db:reset` wrote 6 Todos to `tdl-dev-todos`.
- Status (2026-12-04): the review, the cleanup and the local checks are done, and rule 6 is in `docs/planning/observations.md`. Only the Staging checks of rules 2, 9 and 10 through `https://todos-staging.msemko.com` are open. They wait for ticket 10 to remove the Staging Password. The Production deploy isn't part of this ticket: setup step 5 and the deploy come after the PR merges, through Promote.
- Resolution (2026-12-03): the developer chose to close ticket 09 and move the open Staging checks of rules 2, 9 and 10 to ticket 10's acceptance criteria. Ticket 10 needs ticket 09, and the checks need ticket 10, so the two tickets waited for each other.
- Close (2026-12-03): no squash, by the developer's choice. `966bd05` holds the ticket's code. `ce5fe17` is a rules change, and `c1dd5de` and `494ec3e` are notes. The four commits stay as they are.
- Review result: 1 blocking finding fixed (Spec S1). 2 non-blocking Standards findings recorded above. 1 check deferred (rule 6).
