# Ticket 09: Spec review

Diff: `017b613` against the branch base `767f235`. Judged against ticket 09 and the rulings. The ticket has no Testing acceptance criteria (Verified another way), so I checked no scenario tests.

## Findings

### S1: ci-cd.md doesn't describe the JWT authorizer

- Label: `partial`. Provenance: `new`. Severity: -.
- Criterion: "The infra routing map, `docs/local-development.md` and `docs/ci-cd.md` describe Cognito, the authorizer and the new deploy step."
- Location: `docs/ci-cd.md:101-103`.
- Problem: `docs/ci-cd.md` now covers Cognito (`cognito-idp`, the SSM read) and the new `bin/build-frontend.sh` step. It never mentions the authorizer, and it never says that the deployed API now answers `401` without a token. `infra/CLAUDE.md` and `docs/local-development.md` (lines 106 and 108) do mention it.

## Checked and matching

- The user pool: `allow_admin_create_user_only`, deletion protection from a variable (`true` in prod, the default `false` in Staging), and the name `${local.prefix}-users`.
- Google is the only provider. `email` and `name` are mapped, and the client ID lives in Terraform. A data source reads the secret from the `SecureString` at `/${prefix}/google-client-secret`.
- The app client allows the exact callback and sign-out URLs per Environment. The `localhost:9000` URLs are on only in Staging. The token lifetimes are 60 min, 60 min and 30 days.
- The custom domains are `auth.<domain>`, each with an ACM certificate, a validation record and an alias record.
- The JWT authorizer uses the pool issuer `https://<endpoint>` and the audience is the client ID. It is on every route of `aws_apigatewayv2_route.api`.
- Invariant 8: the access log keeps `correlation_id` and `$context.status`.
- The deploy scripts run build, apply, `bin/build-frontend.sh`, then upload. CI uses `pnpm deploy:staging` and `pnpm deploy:prod`.
- The deploy policy gets `cognito-idp`, `wafv2` and `pricingplanmanager`. The `ssm` right is `ssm:GetParameter` on the secret parameters only.
- The throttling and the log retention are unchanged. No token check in Lambda, no `auth-config.json`, and no third pool.
- `docs/sign-in-setup.md` covers setup steps 1, 2, 5 and 6 and the cleanup. `docs/structure.md` lists both new files. The comment in `frontend/.env` comes from an earlier ticket.

## Not findings

- The committed `google_client_id` is the placeholder `XXXXXXX.apps.googleusercontent.com`. The real IDs are only in the uncommitted working tree (`infra/envs/*/main.tf`). They must go into the commit.
- Still open, as the ticket notes say: rules 2 (Staging), 6, 9 and 10 through the site domain, the cleanup, setup step 5 and `pnpm deploy:prod`. These are manual steps, not gaps in the diff.
- No scope creep found. `enable_token_revocation` and `ALLOW_REFRESH_TOKEN_AUTH` serve rules 6 and 9.
