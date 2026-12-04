# Standards review, ticket 09

Scope: added lines of the 17 files in stat.txt. Rulings checked: none applies.

No hard findings. ADRs 0011, 0013, 0014 and 0015 are respected: the deploy roles get cognito-idp and ssm rights (0011), the Staging test-user step is documented (0013), the user pool has deletion protection in prod and a replacement warning (0015).

## S1 (judgment, new): gaps in the numbering of docs/sign-in-setup.md

Hunk: the "Before the first deploy" part and "Steps 3 and 4 belong to the email forwarder." Section 2 is followed by an h3 "Before the first deploy", then jumps to "## 5". Sections 3 and 4 are missing, and the line that explains the gap names a feature that a new reader does not know. Smell: Mysterious Name. Fix: renumber the sections, or add a one-line pointer to where steps 3 and 4 live. Provenance: new. Severity: -.

## S2 (judgment, new): comments in cognito.tf and main.tf that repeat reasoning

Rule: CODING_STANDARDS.md section 2, "Config files too" (a comment on an option says what each value means in one short line, not the reasoning). The comment blocks that sit above `provider_details` and `attribute_mapping` (about six lines in total), and the file header (about eight lines), hold reasoning that docs/decisions already record. Several of them do state a constraint (Cognito fills the keys itself, so the plan would show a change every time), so keep those and shorten the rest. Provenance: new. Severity: -.

Not findings: the account/main.tf additions `pricingplanmanager:*` and `wafv2:*` match decisions.md line 532. The "has no guard" typo in the Production section of docs/local-development.md is older than the branch base (commit 98190d8).
