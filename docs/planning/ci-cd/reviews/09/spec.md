# Spec review: ticket 09, "One release back"

Result: no findings.

## What was checked

- **The form choice.** `.github/workflows/promote.yml:14` adds "One release back". `decide-promote.ts:122` accepts it. The decision step runs before the AWS login (`promote.yml:51-52`), so each refusal fails the run before AWS.
- **The source of what Production runs.** `decide-promote.ts:107-118` reads `https://todos.msemko.com/version.json`. A non-OK answer, invalid JSON or a missing `version` gives `null`. The run history is not used, as the "Do not" list requires.
- **The sort.** `deploy-decision.ts:92-106` sorts by the ISO date, then by the number as a number. The test at `infra/tests/deploy-decision.test.ts:258` passes the tags in `git for-each-ref` text order and expects `prod-2026-12-03-9` before `-10`.
- **The three refusals.** `deploy-decision.ts:113-127` returns the literal messages of the scenarios. A bare SHA refuses (test at line 282).
- **No tag.** The decision returns `newTag: null`, so the step "Create the Production Tag" skips.
- **Other choices when `/version.json` can't be read.** "The tag below" is tested at line 239. "Staging's commit" is tested at line 181, from an earlier ticket.
- **The CI/CD doc** (`docs/ci-cd.md:30-34`) and **the structure doc** list the new choice. The diff adds no new file.

## Scenario tests

Each of the five ticked scenarios has the named test. Each test calls `decidePromote` (seam 1) with the Given's `/version.json` value, or `null` for a failed read. Each test checks the whole Then with `toEqual` on literal values. No expected value is computed. The tests show no tautology and no seam drift.

## Notes, not findings

- The refusal for a non-empty text field also applies to "One release back". SPEC.md line 130 ("Text with another choice") covers this, so it is not scope creep.
- The ticket's acceptance criterion "The commit checks of the project's verification doc pass" can't be checked by reading the code.
