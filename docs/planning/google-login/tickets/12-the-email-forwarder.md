# 12 - The email forwarder

**Status:** todo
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
- The Gmail address is a new variable, such as `forward_to_email`, in the gitignored account `terraform.tfvars`, next to `alert_email`. The committed example file lists it. SES stays in its sandbox. Terraform creates the verification request for the address.

**The first-time setup.** Write the details of these steps of the spec's checklist into the docs, as numbered steps:

3. Set `forward_to_email` in the account's `terraform.tfvars`.
4. Click the link in AWS's email, for the SES address verification.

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

- [ ] A message to `admin@todos.msemko.com` goes on, from `"<sender's name> via TODO" <admin@todos.msemko.com>`, with the original sender as Reply-To.
- [ ] A sender's address with no display name takes the name's place: `"ana@example.com via TODO" <admin@todos.msemko.com>`.
- [ ] A `FAIL` in the spam or the virus verdict stops the forwarding. The message stays in the bucket.
- [ ] `GRAY` and `PROCESSING_FAILED` don't stop the forwarding.
- [ ] The function keeps the subject and the body as they are.

## Acceptance criteria

- [ ] `terraform fmt -check`, `terraform validate` and `terraform plan -lock=false` pass for the account configuration.
- [ ] **Rules 21 to 24, the email forwarder:** a message from another address to `admin@todos.msemko.com` arrives in Gmail, from `"<name> via TODO"`, and "Reply" answers the sender. A message to `test@todos.msemko.com` bounces. The bucket shows the 30-day lifecycle rule. Verified by a manual check, because SES receives mail only in AWS.
- [ ] First-time setup steps 3 and 4 are in the docs, with their details.
- [ ] The infra routing map describes the forwarder.
- [ ] `docs/structure.md` lists each new file.
- [ ] The commit checks in `docs/agents/verification.md` pass.

## Notes

(Empty. `/forge:implement` adds notes here.)
