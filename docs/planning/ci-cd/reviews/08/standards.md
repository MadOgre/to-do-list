# Standards review, ticket 08

No hard findings. No ruling applies.

## S1 (judgment, new): choice strings repeated
`infra/deploy-decision/decide-promote.ts:120-126`, `deploy-decision.ts:137`. `readChoice` repeats the literals "Staging's commit" and "The tag below" that `PromoteChoice` declares. Also `choice === "Staging's commit"` at line ~138 repeats them. Possible Duplicated Code (CODING_STANDARDS.md, DRY: one source per piece of knowledge). A change to a choice name needs edits in the type, `readChoice`, the workflow options and the tests. Fix: export a `promoteChoices` const array from deploy-decision.ts, derive the type from it, and have `readChoice` check `promoteChoices.includes`. Weigh the gain: the plain code is also readable, so leaving it is acceptable.

## S2 (judgment, new): Primitive Obsession, small
`decidePromote` branches on a string `choice` in two places (decidePromote, decide-promote.ts stagingDeploys ternary). Possible Repeated Switches, only two sites. Recommend leaving it.

## Checked, no finding
- Comments explain why (Rollback needs no Staging API; empty string from GitHub). Fine.
- American English and straight quotes in the added lines.
