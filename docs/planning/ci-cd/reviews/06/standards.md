# Standards review, ticket 06

No hard findings. Two judgment findings.

S1 (judgment, new): infra/deploy-decision/decide-promote.ts, the final writeSummary call.
The literal "Production: https://todos.msemko.com" repeats the host in `productionVersionUrl` (deploy-decision.ts).
Rule: CODING_STANDARDS.md "DRY: each piece of knowledge has one source". Possible Duplicated Code.
Fix: build the line from one exported Production URL constant.

S2 (judgment, new): decide-promote.ts, `resultOf` and `deployedNothing`.
The step name "Deploy to Staging" must match deploy-staging.yml by hand. Comments in both files and docs/ci-cd.md warn about it.
This is knowledge with two sources, which could cause Shotgun Surgery. The coupling is documented and the textbook fix is heavier, so leave it.

Checked and clean: American spelling, straight quotes, no Claude attribution in the diff, no rulings conflict, comments explain why, ADR 0010 and 0011 consistent with promote.yml (production environment, OIDC, no cancel).
