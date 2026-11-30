# Standards review, ticket 09

No hard findings. Two judgment calls.

S1 (judgment, new) infra/deploy-decision/deploy-decision.ts:158-161, `releaseOf`
- Rule: "Crash early" (CODING_STANDARDS.md section 3, a judgment principle).
- A name that doesn't match the regex gives date "" and number 0. It sorts silently as the oldest tag. `decide-promote.ts` reads `refs/tags/prod-*`, so a stray tag such as `prod-hotfix` could reach it. Wrong behavior is possible: the tag sorts first, so "oldest" and "one back" can be wrong.
- Fix: throw on a non-matching name, or filter such names out at the boundary.
- Severity class: possible wrong behavior on a reachable input (a stray `prod-*` tag).

S2 (judgment, new) deploy-decision.ts:158 and :88, Duplicated Code
- The Production Tag format `prod-<date>-<number>` is built in `nextProductionTag` (line 88) and parsed in `releaseOf`. The knowledge lives in two places.
- Low priority. Leaving it is acceptable, because a shared helper would be heavier than the duplication.

Checked and clean: American spelling, straight quotes, imports, `interface` use, comments that explain why, and the docs and structure.md updates. The new tests cover the oldest tag, the walk back, and a missing tag. I did not check the lint or formatting rules that the verification tools enforce. The rulings don't touch this diff. ADR-0010 is not contradicted.
