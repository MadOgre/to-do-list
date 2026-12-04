# Standards review, ticket 12

Scope: added lines of the diff. Nothing contradicts ADR 0011 or the rulings.

## Hard

None found.

## Judgment

S1 (judgment, new, no severity class): `infra/account/mail.tf` (locals, `aws_route53_record.mail_mx`, `aws_iam_role_policy.mail_forwarder`). The string `us-east-1` appears three times, and the SES identity ARN prefix appears twice. Duplicated Code. Use `data.aws_region.current.name` (or a local) once. Plainer.

S2 (judgment, new, no severity class): `infra/account/mail.tf` comments and `infra/account/terraform.tfvars.example`. CODING_STANDARDS.md section 2, "Config files too": a comment on an option says what each value means in one short line, not the reasoning. Several blocks are 3 to 4 lines of reasoning: the file header, `mail_receipt_rule_arn`, the `aws_ses_receipt_rule.admin` comment, the IAM policy comment. It is a judgment call whether Terraform counts as a config file here.

S3 (judgment, new, wrong behavior on a reachable input, minor): `infra/account/mail-forwarder/forwarder.mjs`, `rewriteSender`. It always sets `Reply-To` to the From address and drops the sender's own `Reply-To`. Mail from a list or a ticket system, which sets `Reply-To` on purpose, then answers to the wrong address. Inference only, since no rule names this. It may be intended, so it is worth a ruling.

S4 (judgment, new, no severity class): `forwarder.mjs`, `splitMessage`, `splitHeaders`, `headerName`, `headerValue`, `parseSender`. They are small hand-written header parsers (about 60 lines). Possible Speculative Generality or reinvention. CLAUDE.md says to suggest a well-maintained library when one would do better (for example `postal-mime` or `mailparser`). The Lambda zip has no build step, so a library would need a dependency approval. Report only, and leave it unless the developer wants the library.

Skipped: the `@typedef` JSDoc shapes (not TypeScript, so the `interface` rule does not apply). Format and lint rules are enforced by tools.
