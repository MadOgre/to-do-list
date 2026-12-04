# Spec review: ticket 12, the email forwarder

Base: 767f2350544b8c185594a0f2e915a039b80a8bbc. Commit: a4335d8. Rulings applied: ruling 12 (the SES email identity for `forward_to_email` stays outside Terraform).

## Summary

The diff builds every item under "What to build":

- The MX record, the domain identity and the DKIM records.
- The single receipt rule for `admin@`, with the scan on and the S3 action before the Lambda action.
- The bucket, with the 30-day lifecycle rule.
- The function: `nodejs26.x`, `arm64`, 128 MB, 10 s, a log group kept 14 days, and names that start with `tdl-mail`.
- The `forward_to_email` variable and its line in the example file.
- An IAM send grant on the address only, as ruling 12 asks.
- Setup steps 3 and 4 in `docs/sign-in-setup.md`, the infra routing map, and `docs/structure.md`.

The verdict logic and the From/Reply-To rewrite match rules 21 to 24. Each scenario test goes through the handler (seam 6) and checks literal raw messages. I found no tautological test and no seam drift. I found no scope creep. The quoted-name test (`infra/tests/mail-forwarder.test.ts:77`) is an extra case of the same rule.

## Findings

### F1: partial, new, no severity class

Criterion: "A `FAIL` in the spam or the virus verdict stops the forwarding. The message stays in the bucket."

Check, at `infra/tests/mail-forwarder.test.ts:132`: `expect(sent).toEqual([]);`

The test checks only the first half of the Then. The fake bucket has no state and no delete operation, so the test never checks that the message stays in the bucket. In the current code, `ForwarderServices` has no delete capability (`infra/account/mail-forwarder/forwarder.mjs:20-24`), so the behavior holds by construction. Only the comment at line 117 records that fact. A later change that adds a delete for stopped messages would still pass this test.

Fix: make the fake bucket hold the stored messages, and check that it still holds the stopped message. Another option is to record that the interface makes the delete impossible as the accepted proof.

## Not judged here

- Open criteria: the fmt, validate and plan checks, and the manual check in AWS. Both are still open in the ticket, and the developer runs them.
