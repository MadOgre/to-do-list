# Spec review: ci-cd

## Round 1

- **Clean:** no
- **Reviewers:** a ran, b ran
- **Cost:** 70550 tokens (a 36308, b 34242)
- **Paraphrase check (Q1):** the developer confirmed reviewer A's paraphrase.

| Finding | Severity | Group | Outcome |
| --- | --- | --- | --- |
| compare-1: "No earlier tag" Then unknown (b) | Blocker | Fix | Added under the rules 12 and 20 table, from that table in `decisions.md` |
| compare-2: "Production runs an untagged commit" Then unknown (a, b) | Blocker | Fix | Added under the rules 12 and 20 table: a value that isn't a Production Tag refuses, from that table in `decisions.md` |
| compare-3: "`/version.json` can't be read" Then unknown (b) | Blocker | Fix | Added under the rules 12 and 20 table, from that table in `decisions.md` |
| compare-4: "The tag push fails" Then unknown (a, b) | Blocker | Fix | Added under the rules 13 to 16 table, from that table in `decisions.md` |
| Open Question 1: "Staging's commit" with an unreadable `/version.json` (a-F1, b-F1) | Major | Ask | Q2: A. "Staging's commit" skips the check and says so in the summary. Recorded in `decisions.md` and the spec |
| Open Question 2: a cancelled Staging deploy (a-F1, a-F5, b-F1) | Major | Ask | Q3: A. Promote ignores a cancelled Staging deploy, like a skipped one. Recorded in `decisions.md` and the Refusals section |
| Open Question 3: `actions: read` (a-F1, b-F1) | Major | Ask | Q4: A. `actions: read` in the Promote job only. Recorded in Builder's Discretion |
| Open Question 4: the order of the Production Tags (a-F1, b-F1) | Major | Ask | Q5: A. By the date, then by the number as a number. Recorded in `decisions.md` and the spec |
| Open Question 5: where the seam tests run (a-F1, a-F7, b-F1, b-F2) | Major | Ask | Q6: A. A workspace package with a `test` script, picked by the builder. Recorded in `decisions.md` and Testing Decisions. Corrected the question's claim: the root has `"test": "pnpm -r test"`, which doesn't run the root |
| a-F2, b-F3: no refusal message texts, and no run state for a refusal | Major | Fix | New "Refusals" section: the messages are the Then cells' literal texts, and a refusal fails the run (rule 20) |
| a-F3, b-F4: "One release back" edge cases | Blocker / Major | Fix | Same edit as compare-1 to compare-3 |
| a-F4, b-F5: how Promote tells a skipped Staging deploy from a real pass | Major | Contest, as builder's discretion | Rule 11 says a skipped deploy doesn't count. How the code tells them apart is the builder's choice |
| a-F5: the order of two rule 11 refusals at once | Major | Ask | Q7: A. The first refusal in rule 11's order. Recorded in `decisions.md` and the Refusals section |
| a-F6, b-F6: tag push failure | Major | Fix | Same edit as compare-4 |
| b-F6: the source of the tag number, and two Promotes that race | Major | Contest | Rule 14 lets only one Production deploy run at a time, so no race exists. The deploy jobs check out the tags (`fetch-depth: 0`) |
| a-F7: the spec names a "Verified another way" section that it doesn't have | Major | Fix | Added the section under Behavior, from `decisions.md`'s `## Verified Another Way` |
| a-F8: the "Behind `master`" update flow | Major | Decline | The hidden Then names the **Update branch** button and the six new checks |
| a-F9, b-F8: what "part of `origin/master`" means, and whether ignored files count | Major | Fix | Added under the rules 17 to 19 table: an older commit in the history passes (the "A Production Tag on the laptop" scenario). Ignored files don't count (invariant 1) |
| b-F3: does the "already runs" refusal apply to "The tag below" | Major | Fix | Added under the rules 12 and 20 table, from the rule 11 scenario "Production already runs that commit" |
| b-F7: a re-run of an old Staging deploy passes with nothing deployed | Major | Contest | Rule 21 and its table settle it. How the job reads the newest `master` is the builder's choice |
| b-F9: how rule 17 fails a run from a branch | Major | Fix | Added under the rules 17 to 19 table, from the "The button from a branch" scenario |
| b-F10: runner setup for the `terraform` and `e2e` jobs | Major | Contest, as builder's discretion | The finding asks how to check setup claims. "Everything else, the builder decides alone." |

## Round 2

- **Clean:** no
- **Reviewers:** a ran, b ran
- **Cost:** 72471 tokens (a 37434, b 35037)

| Finding | Severity | Group | Outcome |
| --- | --- | --- | --- |
| a-F1, b-F1: refusal messages are in the Then cells, which are empty | Blocker | Contest | The real spec has each refusal's literal text in its Then cell. Only the hidden copy empties the cells |
| a-F2, b-F2: how Promote tells a skipped Staging deploy from a real pass | Major | Settled | Same as round 1 a-F4, b-F5. Not reopened |
| a-F2: "last" Staging deploy with re-runs out of order | Major | Contest | Rule 21 makes a re-run of an old commit skip, and a skip doesn't count (rule 11). So only a deploy of the newest `master` can pass after a newer one |
| a-F3, b-F9: `unit-tests` names `pnpm test` and the `verbose` reporter, and the annotations can get lost | Major | Fix | Vitest 5.1.2 (`dist/chunks/defaults.*.js`) adds `github-actions` only to its default list, and `--reporter` replaces that list. The spec now says that the CI command names both reporters |
| a-F4, b-F3: how Promote compares the `/version.json` value with a commit | Major | Contest, as builder's discretion | Rule 11 says "Production already runs that commit". How the code reads a commit from a `git describe` value is the builder's choice |
| a-F5, b-F5: the tag number after a failed tag push | Major | Settled | Same as round 1 b-F6. The "The tag push fails" Then gives the commands to push the tag by hand |
| a-F6: what `/version.json` and the summary show for a Promote of a tagged commit | Major | Contest | The "Promote after a Rollback" Then says `/version.json` shows the existing tag. The summary entry in Builder's Discretion lists "the tag" |
| b-F4: what counts as a Production Tag in the text field | Major | Contest | `GLOSSARY.md` defines a Production Tag, and the "An unknown tag" Then refuses `v1.0`. Whitespace handling is the builder's choice |
| b-F6: the order of "One release back" after a Rollback | Major | Contest | Spec-review round 1, Q5 settled the order: by the date, then by the number. The "Two back" scenario shows repeated clicks |
| b-F7: rules 1 and 5 to 7 have no stated check, and the spec said the manual checks covered them | Major | Fix | Corrected the Testing Decisions line to list the rules that "Verified another way" covers. How to check rules 1 and 5 to 7 is the builder's choice |
| b-F8: how the Staging job reads the newest `master` for rule 21 | Major | Settled | Same as round 1 b-F7. Not reopened |
| b-F9: rule 4's text is only a prefix | Major | Decline | The "No infra change" Then has the full text |
| b-F10: tag push after a half-done Promote | Major | Contest | Rule 15 says "pushes the tag only after the deploy passes. A failed Promote pushes no tag." The summary's content is in Builder's Discretion |

## End

The developer stopped after round 2. No Blocker or Major finding was open: both round 2 fixes were in the spec. The next step is `/forge:to-tickets`.

## Settled list

- a-F4, b-F5: contested, as builder's discretion. Rule 11 sets the behavior, and the code's mechanism is the builder's choice.
- b-F6 (tag number source and race): contested. Rule 14 prevents the race, and the deploy jobs fetch the tags.
- b-F7: contested. Rule 21 and its table settle the re-run behavior.
- b-F10: contested, as builder's discretion. The finding asks how to check runner setup.
- a-F8: declined. The scenario table names the update flow.
- a-F1, b-F1 (round 2): contested. The real spec has the literal refusal texts in its Then cells.
- a-F2 (round 2, re-run order): contested. Rule 21 and rule 11 settle it.
- a-F4, b-F3 (round 2): contested, as builder's discretion. Reading a commit from a `git describe` value is code.
- a-F6 (round 2): contested. The "Promote after a Rollback" Then and the summary entry settle it.
- b-F4 (round 2): contested. `GLOSSARY.md` and the "An unknown tag" Then settle it.
- b-F6 (round 2): contested. Round 1, Q5 settled the order.
- b-F9 (round 2, rule 4 text): declined. The Then has the full text.
- b-F10 (round 2): contested. Rule 15 settles it.
