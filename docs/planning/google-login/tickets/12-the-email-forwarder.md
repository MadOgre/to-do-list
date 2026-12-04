# 12 - The email forwarder

**Status:** done
**Blocked by:** 11
**Model:** opus
**Skills:** `tdd` for the test-first loop at the forwarder's handler
**Pattern:** `aws_lambda_function.api` in `infra/modules/app/main.tf`: copy the shape of the function, its role and its log group. The function's code is a plain `.mjs` file that `archive_file` zips, with no build step, and a vitest test in `infra/tests/`. Don't copy: the API's esbuild bundle. The Terraform lives in `infra/account/` (ADR 0011). The new variable: `alert_email` in `infra/account/main.tf` and `infra/account/terraform.tfvars.example`: copy its shape.

## What to build

The privacy policy's address works. A message to `admin@todos.msemko.com` arrives in the developer's Gmail.

- An MX record sends mail for `todos.msemko.com` to SES. SES verifies `todos.msemko.com` with DKIM records in Route 53.
- A receipt rule stores each message for `admin@` in an S3 bucket, and starts a small Lambda function. SES refuses mail to any other address at `todos.msemko.com`.
- The function reads SES's spam and virus verdicts. A `FAIL` in either one stops the forwarding. `GRAY` and `PROCESSING_FAILED` don't stop it. A message with a failed verdict stays in the S3 bucket until the lifecycle rule deletes it.
- The function rewrites the sender, and sends the message on through SES. **From** is `"<original sender's name> via TODO" <admin@todos.msemko.com>`. **Reply-To** is the original sender's address. If the sender's address has no display name, the address takes the name's place: `"ana@example.com via TODO" <admin@todos.msemko.com>`. The function keeps the subject and the body as they are.
- A lifecycle rule deletes each stored message after 30 days.
- The function: `nodejs26.x`, `arm64`, 128 MB, a timeout of 10 seconds, and a log group with 14 days of retention. Each resource's name starts with `tdl-mail`.
- The Gmail address is a new variable, such as `forward_to_email`, in the gitignored account `terraform.tfvars`, next to `alert_email`. The committed example file lists it. SES stays in its sandbox. The SES email identity for the address stays outside Terraform, and Terraform only grants the function permission to send to the address (ruling 12).

**The first-time setup.** Write the details of these steps of the spec's checklist into the docs, as numbered steps:

3. Set `forward_to_email` in the account's `terraform.tfvars`.
4. If the address isn't a verified SES email identity yet, verify the address in the SES console, and click the link in AWS's email (ruling 12).

The developer applies the account configuration from the laptop. The apply waits for the developer's yes.

## Seam under test

Seam 6: the forwarder function's handler, with sample SES events in a vitest test in `infra/tests/`.

## Do not

- Don't forward to `alert_email` (Rejected Alternatives: one name means one thing).
- Don't use a third-party forwarding service, such as ImprovMX (Rejected Alternatives).
- Don't build "Send as `admin@todos.msemko.com`" (Out of scope 10, Deferred).
- Secrets: the forwarding address never reaches git.
- The monthly cost budget of 10 USD and its alerts stay (Invariant 11).

## Testing acceptance criteria

The spec gives rules 21 to 24 with no scenario table. This ticket proves these rules at the forwarder's handler:

### Rule 21 to 24: The email forwarder

- [x] A message to `admin@todos.msemko.com` goes on, from `"<sender's name> via TODO" <admin@todos.msemko.com>`, with the original sender as Reply-To.
  Test: `infra/tests/mail-forwarder.test.ts::The email forwarder for admin@todos.msemko.com > forwards a message from "<sender's name> via TODO", with the original sender as Reply-To`
- [x] A sender's address with no display name takes the name's place: `"ana@example.com via TODO" <admin@todos.msemko.com>`.
  Test: `infra/tests/mail-forwarder.test.ts::The email forwarder for admin@todos.msemko.com > puts the sender's address in the name's place when the sender has no display name`
- [x] A `FAIL` in the spam or the virus verdict stops the forwarding. The message stays in the bucket.
  Test: `infra/tests/mail-forwarder.test.ts::The email forwarder for admin@todos.msemko.com > doesn't forward a message with spam verdict $spam and virus verdict $virus`
- [x] `GRAY` and `PROCESSING_FAILED` don't stop the forwarding.
  Test: `infra/tests/mail-forwarder.test.ts::The email forwarder for admin@todos.msemko.com > forwards a message with spam verdict $spam and virus verdict $virus`
- [x] The function keeps the subject and the body as they are.
  Test: `infra/tests/mail-forwarder.test.ts::The email forwarder for admin@todos.msemko.com > keeps the subject and the body as they are`

## Acceptance criteria

- [x] `terraform fmt -check`, `terraform validate` and `terraform plan -lock=false` pass for the account configuration.
- [x] **Rules 21 to 24, the email forwarder:** a message from another address to `admin@todos.msemko.com` arrives in Gmail, from `"<name> via TODO"`, and "Reply" answers the sender. A message to `test@todos.msemko.com` bounces. The bucket shows the 30-day lifecycle rule. Verified by a manual check, because SES receives mail only in AWS.
- [x] First-time setup steps 3 and 4 are in the docs, with their details.
- [x] The infra routing map describes the forwarder.
- [x] `docs/structure.md` lists each new file.
- [x] The commit checks in `docs/agents/verification.md` pass.

## Notes

- Base: a8650b5e1caffba4a091d0d1410f75f739d9c268
- Build block (2026-12-03): the builder found that the `forward_to_email` address is already a verified SES email identity in the account (us-east-1), created outside this repo. The ticket says "Terraform creates the verification request for the address", and an `aws_sesv2_email_identity` for that address would fail at apply. The builder stopped before the Terraform and asked how the account configuration treats the existing identity.
- Tree state: uncommitted, untracked work. `infra/account/mail-forwarder/forwarder.mjs` (the logic, built by `createForwarder`), `infra/account/mail-forwarder/index.mjs` (the Lambda entry point, SDK from the runtime) and `infra/tests/mail-forwarder.test.ts` (10 passing tests for rules 21 to 24). Not done: `mail.tf`, the `archive` provider and `terraform init`, `allowJs`/`checkJs` in `infra/tsconfig.json`, the docs, fmt, validate and plan.
- Read-only facts: no active SES receipt rule set in the account. `todos.msemko.com` has no MX record yet. SES is in the sandbox. One other identity exists, the domain `mikesemko.com`.
- Expected cost: under 0.01 USD a month at a few messages a month.
- Known limit: an encoded non-ASCII name (`=?UTF-8?...?=`) stays inside the quotes as it is. Gmail usually decodes it.
- No ticket waits for this one.
- Resolution (2026-12-03): the developer chose to leave the existing SES email identity outside Terraform (ruling 12). The spec and this ticket are corrected. A new builder continues from the current code.
- Build: `a4335d8`. 63 of 63 infra tests, ESLint, the `infra` type check, `terraform validate` and the account plan (18 to add, 0 to change, 0 to destroy) pass. `terraform fmt -check -recursive infra` fails only on the developer's gitignored `infra/account/terraform.tfvars`, so the fmt box stays unticked until the developer settles the file.
- Review (round 0, `reviews/12/`): Standards S1 to S4 `judgment`. Spec F1 `partial`.
- Blocking: Spec F1. The `FAIL` verdict test doesn't check that the message stays in the bucket.
- Declined: Standards S3 (the sender's own Reply-To is dropped). The spec settles it: "**Reply-To** is the original sender's address."
- Non-blocking: Standards S1 (`us-east-1` and the SES ARN prefix repeat in `mail.tf`), S2 (long comments in `mail.tf`), S4 (hand-rolled header parsing; a mail-parsing library needs the developer's approval).
- Format (2026-12-03): with the developer's yes, the orchestrator ran `terraform fmt` on the gitignored `infra/account/terraform.tfvars`. `terraform fmt -check -recursive infra` passes now.
- Blocking, fixed in round one: Spec F1. The `FAIL` verdict test now checks that the message stays in the bucket (`43044e6`). The builder showed the test fails when the forwarder deletes the message.
- Account apply (2026-12-03): with the developer's yes, `terraform -chdir=infra/account apply` added 18 resources, with 0 changed and 0 destroyed. SES verified `todos.msemko.com` at once (DKIM `SUCCESS`).
- Manual check (2026-12-03): the developer ran every step and all pass. Mail to `admin@` arrives in Gmail from `"<name> via TODO"`, "Reply" answers the sender, mail to `test@` bounces, and the bucket shows the 30-day lifecycle rule.
- Close (2026-12-03): 1 blocking finding fixed (Spec F1). 1 declined (Standards S3, settled by the spec). 3 non-blocking (S1, S2, S4). 0 deferred.
