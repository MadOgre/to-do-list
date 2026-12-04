# Spec review: google-login

## Round 1

- **Clean:** no
- **Reviewers:** a ran, b ran
- **Cost:** 79,923 tokens (a 42,355, b 37,568)

The hidden copy blanked 45 Then cells. Most Blockers are one problem: the text above each table didn't state the rule, so the reviewers couldn't predict the Then. The fix for each one adds one rule paragraph above the table. The spec's own Then values and `decisions.md` ("Rules and Scenarios") are the source.

| Finding | Severity | Group | Outcome |
| --- | --- | --- | --- |
| compare-1: rule 1, unknown address not predicted (a-F2, b-F1) | Blocker | Fix | Rule 1 now names the one guarded address `/` and the open addresses. Source: rule 1 Then |
| compare-2: rule 2, the authorize parameters and the landing address not predicted (a-F4, a-F5, b-F1) | Blocker | Fix | Rule 2 now states the parameters and "always lands on `/`". Source: rule 2 Then |
| compare-3: rule 4, the address and the text after a failed callback not predicted (a-F3, b-F1, b-F2) | Blocker | Fix | Rule 4 now states `/sign-in`, the text, no stored User and no token request for a wrong `state`. Source: rule 4 Then |
| compare-4: rule 7, the text and the deleted User not predicted (a-F3, b-F2) | Blocker | Fix | Rule 7 now states the result for every failed renewal. Source: rule 7 Then |
| compare-5: rule 8, the letter case and the no-name case not predicted (a-F6, b-F3) | Blocker | Fix | Rule 8 now states the letter, the accessible name and the tooltip. Source: rule 8 Then |
| compare-6: rule 9, the revoke failure and the landing page not predicted (a-F7, b-F3) | Blocker | Fix | Rule 9 now states the steps, and that a failed revoke doesn't stop them. Source: rule 9 Then |
| compare-7: rule 11, `PATCH` and `DELETE` on another User's Todo not predicted (a-F9, b-F6) | Blocker | Fix | Rule 11 now states `404 not_found` and `204`. Source: `set-todo-completed.ts`, `delete-todo.ts` |
| compare-8: rule 13, the result of a `401` not predicted, and the clash with invariant 3 (a-F8, b-F2) | Blocker | Fix | Rule 13 now states the result and "no pop-up". Invariant 3 now excepts a `401`. Source: rule 13 Then |
| compare-9: rules 14 and 15, the signed-out back link not predicted (a-F13, b-F8) | Blocker | Fix | Rule 14 and 15 now states both links. Source: the rule's Then |
| compare-10: rule 16, the `401` body not predicted (a-F11, b-F4) | Blocker | Fix | Rule 16 now states the body and the `401` cases. A token with no `sub` or no `exp` gets `401`. Source: rule 16 Then, Guarantees, "plays API Gateway's part" |
| compare-11: rule 17, the no-token result and the unknown value not predicted, and seam 3's wording (a-F10, b-F4) | Blocker | Fix | Rule 17 now states both. Seam 3 now says that e2e mode always returns `e2e-user`. Source: rule 17 Then |
| compare-12: rule 18, the message and the stop point not predicted (a-F12, b-F5) | Blocker | Fix | Rule 18 now states the message and that each command stops before a change. Source: rule 18 Then |
| a-F1: every Then is empty, and `decisions.md` isn't available | Blocker | Contest | The hidden copy blanks the Then cells on purpose. The real spec holds them, and the rule paragraphs now state them |
| a-F17: `design/DESIGN.md` and the other cited files aren't at the cited paths | Major | Fix | The Behavior intro now names the spec's folder for these paths |
| a-F13: where `privacy-policy.md` is | Major | Fix | The same edit as a-F17 |
| a-F14: the loading state on the to-do screen, and the renewal order on start | Major | Contest, as builder's discretion | Builder's Discretion: "While the library loads the stored User". The order is the library's automatic renewal |
| a-F11: an ID token, clock skew, a scheme other than `Bearer` | Major | Contest, as builder's discretion | "Everything else, the builder decides alone." The dev server listens only on `localhost` |
| a-F12: the warning's wording, and `SEED_OWNER_ID=demo-owner` | Major | Contest, as builder's discretion | Rule 18 says that the warning names the two owner IDs. The wording is the builder's |
| a-F5: the fake Cognito domain value in the e2e config | Major | Contest, as builder's discretion | Testing Decisions seam 1: "The e2e config's fake Cognito settings". The value is a test value |
| a-F4: the history entry on redirects | Major | Contest, as builder's discretion | "Everything else, the builder decides alone." |
| a-F16: the forwarder rules have no scenarios | Major | Ask | Q6: the sender's address takes the name's place. Recorded in `decisions.md` and the forwarder bullet. The other cases are Decline: SES refuses other addresses, and the function keeps the subject and the body |
| Open Question 1: the e2e setting's name (a-F10, b-F4) | Major | Ask | Q2: `DEV_AUTH=e2e`. Recorded in rule 17 and the token check |
| Open Question 2: the deployed callback and sign-out URLs (a-F15, b-F7) | Major | Ask | Q3: the deployed URLs on both sites' domains. Recorded in "Local development and the e2e tests" |
| Open Question 3: filling in `frontend/.env.local` (a-F15, b-F7) | Major | Ask | Q4: a one-time copy from `terraform output`. Recorded as setup step 6, and in the sign-in bullets |
| Open Question 4: the `sub` in the sample events (a-F15, b-F7) | Major | Ask | Q5: `api/dev/invoke.ts` uses `SEED_OWNER_ID`. Recorded in "Local development and the e2e tests" |
| chat-1: a contributor without Staging access can't use `pnpm dev` (raised by the developer during Q4) | Major | Ask | Q7: `pnpm dev:offline` and a console snippet. Recorded in `decisions.md` and "Local development and the e2e tests" |
| Paraphrase check | - | Ask | Q1: yes, it matches. The two paraphrases don't contradict each other |

## Round 2

- **Clean:** no
- **Reviewers:** a ran, b ran. Reviewer a returned its report in its final message and didn't write the file. The coordinator saved that message unchanged as `round-02/reviewer-a.md`.
- **Cost:** 85,646 tokens (a 44,227, b 41,419)

Every prediction now matches the real Then values. The round 1 fixes work. No compare finding is a Blocker. Both reviewers' findings are Major.

| Finding | Severity | Group | Outcome |
| --- | --- | --- | --- |
| a-F2, b-F1: a reload with an expired access token and a valid refresh token | Major | Fix | Rule 5 now renews first and shows the to-do screen, with a new scenario. Source: scope item 6 |
| a-F3, b-F4: the message after a reload of `/sign-in` | Major | Ask | Q1: the message shows once. Recorded in the Behavior intro |
| b-F4: a failed renewal on `/privacy` | Major | Ask | Q2: the person stays on `/privacy`. Recorded in rule 7, with a new scenario |
| a-F4: the message after "Sign out", then `/` | Major | Fix | Rule 1 now says that the Sign-in Page shows no error text. Source: rule 1 and rule 9 Then |
| a-F5, b-F3: the `/auth/callback` edge cases | Major | Fix | Rule 4 now lists what a failure is. Source: rule 4's "Every failure" and its Then |
| a-F5, b-F3: a signed-in person on `/auth/callback` | Major | Ask | Q3: the person goes to `/`. Recorded in rules 3 and 4 |
| b-F5: which token holds the name and the email | Major | Fix | Rule 8 now names the ID token's claims (the stored User's `profile`). The e2e stored User gets a `profile`. Source: Cognito's access token carries no `name` or `email` |
| b-F6: which SES verdicts stop the forwarding | Major | Ask | Q4: only `FAIL` stops the forwarding. Recorded in rules 21 to 24 and the forwarder bullet |
| b-F6: attachments, sizes, failures and loops in the forwarder | Major | Contest, as builder's discretion | The spec keeps "the subject and the body as they are". The rest: "Everything else, the builder decides alone." |
| a-F9, b-F9: rule 19 states no rule | Major | Fix | Rule 19 now states the rule. Source: Implementation Decisions ("every response") and the Then |
| a-F1, b-F7: the dev server's token parsing | Major | Contest | Settled in round 1 (a-F11). The dev server logs no `401`, because Invariant 8 covers only requests that reach Lambda |
| b-F2: the discovery request of `oidc-client-ts` | Major | Contest, as builder's discretion | Rule 2's Why: "straight" means no Cognito page in between. Static endpoints or discovery: "Everything else, the builder decides alone." |
| a-F6, b-F8: the seed warning's wording, `demo-owner` as the value, the exact `DEV_AUTH` error text | Major | Contest | Settled in round 1 (a-F12). Rule 17 copies the `DATABASE` error in `api/dev/dev-database.ts` |
| a-F7: `PATCH` with a stale version on another User's Todo | Major | Contest | `setTodoCompleted` in `todos-repository.ts` returns `not_found` when no item exists for the Owner, before `version_conflict` |
| a-F8, b-F10: "Sign out" with no refresh token, and the revoke body | Major | Contest | Rule 9: "Sign out" never stops on an error. The revoke body is the library's documented request |
| a-F10: no seam tests the repository's Owner filter | Major | Contest | `todos-repository.ts` keys every Todo by `owner_id` today, and the feature doesn't change the repository |
| Rule 12 states no rule | - | Fix | Rule 12 now has one sentence. Source: its Then |

## Round 3

- **Clean:** no
- **Reviewers:** a ran, b ran. Both wrote their report files (checked with `test -s`).
- **Cost:** 90,084 tokens (a 42,580, b 47,504)

All 47 predictions match the real Then values, including the two new scenarios. No compare finding is a Blocker. Both reviewers' findings are Major.

| Finding | Severity | Group | Outcome |
| --- | --- | --- | --- |
| a-F1, b-F2: a stored User with an expired access token opens `/sign-in` | Major | Fix | Rule 3 now renews first, as in rule 5, then goes to `/`. A failed renewal follows rule 7. Source: rules 3, 5 and 7 |
| a-F2, b-F2: a signed-in person whose callback is in progress | Major | Ask (churn) | Q1: rules 2 and 4 apply. A failure keeps the User and goes to `/`. Recorded in rule 3. The gap was at the place of the round 2 Q3 fix |
| a-F6: `pnpm invoke` without `SEED_OWNER_ID` | Major | Fix | The invoke bullet now stops with rule 18's message. Source: "The Seed": `SEED_OWNER_ID` is required |
| a-F8, b-F8: an empty name, or a name that starts with a non-letter | Major | Ask | Q2: an empty or blank name counts as no name. A non-letter shows as it is. Recorded in rule 8 |
| a-F8, b-F8: a stored User with no `profile` | Major | Contest | Implementation Decisions: the e2e stored User has a `profile`. No older stored Users exist |
| b-F6: a revoke request that hangs | Major | Ask | Q3: at most 5 seconds. Recorded in rule 9 |
| a-F11: a failed `/logout` redirect | Major | Decline | The browser is then on Cognito's page, where the app can't act |
| a-F3, b-F7: the text's lifetime after a click, a link or a callback reload | Major | Contest | The Behavior intro: "Each text shows once". Rule 4 makes a callback with no stored state a failure, which shows the text again |
| a-F4: a failed renewal on the NotFound page or `/sign-in` | Major | Contest | Rule 7 sends every page except `/privacy` to `/sign-in` |
| a-F5: the Clear Completed count | Major | Contest | Invariant 1 keeps the success response. Rule 11 deletes only Ana's Todo |
| a-F7, b-F3: the dev server's token parsing | Major | Contest | Settled in round 1 (a-F11) |
| a-F9, b-F4: the forwarder's handler contract, bounces, MIME | Major | Contest | Settled in round 2 (b-F6). A `FAIL` message stays in the bucket ("The email forwarder"). The manual check names the bounce for other addresses |
| a-F10: the renewal timing | Major | Contest, as builder's discretion | Builder's Discretion: "The automatic renewal is on." |
| b-F1: no seam shows the Repository's Owner filter | Major | Contest | Settled in round 2 (a-F10) |
| b-F5: the exact `DEV_AUTH` text, and an empty value | Major | Contest | Settled in round 2 (a-F6, b-F8) |

## End of the review

After round 3, the developer chose to stop (the round limit). Every finding is answered or settled. No round checked the round 3 answers.

## Settled list

- a-F1: contested, the hidden copy blanks the Then cells on purpose.
- a-F14: contested, builder's discretion (the loading state).
- a-F11: contested, builder's discretion (token details beyond rule 16's cases).
- a-F12: contested, builder's discretion (the warning's wording).
- a-F5: contested, builder's discretion (the fake Cognito domain value).
- a-F4: contested, builder's discretion (the history entry).
- b-F6 (forwarder): contested, builder's discretion (attachments, sizes, failures, loops).
- b-F2: contested, builder's discretion (static endpoints or discovery).
- a-F7: contested, `todos-repository.ts` settles the order.
- a-F8, b-F10: contested, rule 9 and the library's revoke request.
- a-F10: contested, the repository keys by `owner_id` today.
- a-F8, b-F8 (no `profile`): contested, the e2e stored User has a `profile`.
- a-F3, b-F7: contested, "Each text shows once" and rule 4's failure list.
- a-F4: contested, rule 7 covers every page except `/privacy`.
- a-F5: contested, Invariant 1 and rule 11.
- a-F10: contested, builder's discretion (the renewal timing).
