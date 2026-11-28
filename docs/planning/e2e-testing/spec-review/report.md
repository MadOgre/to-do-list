# Spec review: e2e-testing

## Round 1

- **Clean:** no
- **Reviewers:** a ran, b ran
- **Cost:** 64,700 tokens (a 31,683, b 33,017)

| Finding | Severity | Group | Outcome |
| --- | --- | --- | --- |
| compare-1: Clear Completed dialog texts hidden in the Then cells | Blocker | Fix | Rule 6 now gives both dialog texts. Source: `decisions.md` scenarios, `Home.tsx` `confirmClearCompleted` |
| compare-2: the footer's filters below `sm`, and the layout at desktop width | Blocker | Fix | Rule 10 now gives `sm` as 48em (768 px) and both layouts. Source: `decisions.md` scenarios, `_mantine.scss`, `Home.tsx`, `TodoFooter.tsx` |
| compare-3: the `version_conflict` and `not_found` texts (also b-F3) | Blocker | Fix | Rules 12 and 13 now quote both texts. Source: `decisions.md` scenarios, `error-text.ts` |
| compare-4: the state after a failed change and a failed create (also a-F3, b-F4) | Blocker | Fix | Rule 14 now gives both states. Source: `decisions.md` scenarios |
| b-F1, a-F2: the reset's mechanism and order | Blocker | Ask | Q2, answer A: the `webServer` command is `pnpm db:reset && pnpm dev` |
| b-F2: the `webServer` readiness check | Blocker | Ask | Q2, answer A: Playwright waits for `http://localhost:9000/api/todos` |
| b-F8: rule 18 names which port | Major | Ask | Q2, answer A: the message names the URL. A manual check that the ports are free after a run joins "Verified another way" |
| Q1: reviewer A's paraphrase | - | Ask | Q1, yes: the paraphrase matches |
| a-F2, b-F1: the reset leaves the six Demo Todos | Major | Fix | The spec now says the first clean-up deletes them. Source: `decisions.md`, "An empty table before each test", `reset-local-db.ts` |
| Open Question 1, a-F1, b-F6: the agent labels | Major | Ask | Q3, answer A: the `CLAUDE.md` rule also covers `pnpm test:e2e`. The open question is closed |
| a-F7, b-F7: what the `PORT` removal changes | Major | Fix | The spec now names the startup check, the startup line, a left-over `PORT` and the `PORT=3001` example. Source: `decisions.md` "Ports", `api/dev/server.ts`, `docs/local-development.md` |
| a-F3: which request `page.route` fails, and the pop-up closing on its own | Major | Contest, as builder's discretion | "Everything else, the builder decides alone." |
| a-F5, b-F5: how a test finds the filter card, and duplicate filters in the page | Major | Contest, as builder's discretion | The "Selectors" entry. Hidden elements are out of the accessibility tree |
| a-F6: how the test sees that the page is dark | Major | Contest, as builder's discretion | The rule asks how to check. The "Selectors" entry bans only CSS classes and test IDs |
| a-F8: the 500-character boundary, and `fill` or typing | Major | Contest | The real Then says "the list shows the new Todo", and both reviewers predicted it. The input method is builder's discretion |
| a-F9: how to prove that no dialog opens, and the count after a completion | Major | Contest, as builder's discretion | The rule asks how to check. The count is not part of that scenario |

## Round 2

- **Clean:** no
- **Reviewers:** a ran, b ran
- **Cost:** 80,610 tokens (a 39,298, b 41,312)
- **Predictions:** both reviewers predicted every hidden Then correctly. No compare finding.

| Finding | Severity | Group | Outcome |
| --- | --- | --- | --- |
| a-F1, b-F1: the e2e run can reach AWS through `DATABASE` | Blocker | Fix | The `webServer` `env` now sets `DATABASE=local`. Source: invariant 2, `todos-repository.ts`, `reset-local-db.ts` |
| b-F2: a missing root `.env` | Major | Fix | The spec now says the run needs the root `.env`, as `pnpm dev` does. Source: `api/package.json` (`--env-file`), `docs/local-development.md` step 5 |
| a-F5: where the 60 seconds is set, and a failed reset | Major | Fix | The spec now says 60 s is Playwright's default, and a failed reset ends the run at once. Source: Playwright's `webServer` docs and `webServerPlugin.ts` |
| b-F6: the `PORT` lines in `.env.example` | Major | Fix | The spec now says `PORT` leaves with its comment. Source: `decisions.md`, "Ports" |
| b-F3: the input after "Spaces only" | Major | Decline | The real Then settles the result. The input's content isn't part of the scenario |
| a-F2, b-F4: how to see "struck through" | Major | Contest, as builder's discretion | The rule asks how to check. The "Selectors" entry bans only CSS classes and test IDs |
| a-F4, b-F4: what else the failed-load page shows | Major | Decline | The real Then names the text that the page shows. Extra checks are builder's discretion |
| a-F6: how the fixture creates a Completed Todo and deletes every Todo | Major | Contest, as builder's discretion | The "set-up of Todos" entry |
| a-F3: telling the filter card from the footer's filters | Major | Settled | Already on the settled list (a-F5, b-F5 in round 1) |
| a-F7: waits in the two-tab tests, and the pop-up closing | Major | Settled | Already on the settled list (a-F3 in round 1) |
| b-F5: which requests `page.route` fails | Major | Settled | Already on the settled list (a-F3 in round 1) |

## Settled list

- a-F3, the request pattern and the pop-up timing: contested, builder's discretion.
- a-F5, b-F5, finding the filter card: contested, builder's discretion.
- a-F6, how to observe the dark page: contested, builder's discretion.
- a-F8, the 500-character boundary: contested, the Then settles it.
- a-F9, proving that no dialog opens: contested, builder's discretion.
- a-F2, b-F4 (round 2), seeing "struck through": contested, builder's discretion.
- a-F6 (round 2), the fixture's API calls: contested, builder's discretion.
- b-F3 (round 2), the input after "Spaces only": declined, the Then settles it.
- a-F4, b-F4 (round 2), the failed-load page: declined, the Then settles it.
