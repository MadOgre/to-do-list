# Spec review: cloud-deployment

## Round 1

- **Clean:** no
- **Reviewers:** a ran, b ran
- **Cost:** 72,183 tokens (a 38,257, b 33,926)
- **Paraphrase check (Q1):** the developer answered A: reviewer a's paraphrase matches the intent.
- **After the round:** the merge of `master` renumbered this feature's ADRs to 0004 to 0006, and added invariant 9 (`pnpm test:e2e`) and the note that the end-to-end tests stay local. Source: chat, after the merge.

| Finding | Severity | Group | Outcome |
| --- | --- | --- | --- |
| compare-1: `/api` with no slash (a predicted the Home Page, b "doesn't say"). Also a-F2, b-F1 | Blocker | Fix | Rule 5 now says that the browser keeps its URL, that the router reads the original path, and that `/api` is a page path. Source: `decisions.md`, Rule 5 |
| compare-2: a page path with a dot (b "doesn't say the status"). Also b-F13 | Blocker | Fix | Rule 7 and the bucket now say 403, from `s3:GetObject` with no `s3:ListBucket`. Source: `decisions.md`, Rule 7 |
| compare-3: a query string (b predicted 200, a "204 or 200") | Blocker | Fix | Rule 6 now names 204 with no body. Source: `noContent` in `api/src/route-handler-tools/responses.ts` |
| compare-4: Rules 9 to 13 (b "doesn't say per scenario") | Blocker | Contest | The rule text states each Then. Reviewer a predicted every one of them from rules 9 to 13 |
| compare-5: the warning's words (a "the exact words aren't given") | Blocker | Fix | Rule 14 and the Seed Staging steps now quote the warning. Source: `decisions.md`, Rule 14 |
| compare-6: the no-login and not-deployed messages (a). Also a-F1, part of b-F5 | Blocker | Fix | Rule 17 and the Seed Staging steps now quote both messages. Source: `decisions.md`, Rule 17 |
| compare-7: the dev server's login warning (a "the wording isn't given"). Also part of a-F6 and b-F11 | Blocker | Fix | Rule 18 now quotes `NOT_LOGGED_IN_MESSAGE`. Source: `api/dev/server.ts` |
| compare-8: a failure part-way (b "not derivable") | Blocker | Fix | Rule 17 now states the error, the exit code 1 and the rerun. Source: `decisions.md`, Rule 17 |
| a-F3, b-F4: Basic header parsing, a store read error, an empty stored value | Major | Fix | Function step 1 now lists every 401 case, with the split at the first colon. Sources: Rules 1 and 2 in `decisions.md`, RFC 7617 |
| b-F3: the sign-in box on a fetch 401 | Major | Fix | Rule 4 now names the `WWW-Authenticate` header as the reason, and step 12 of the manual check as the check. Source: `decisions.md`, Rules 3 and 4 |
| b-F12: the headers and the origin of `/api/*` | Major | Fix | The distribution now names the origin, no origin path, and the managed policies `CachingDisabled` and `AllViewerExceptHostHeader`. Source: `aws_apigatewayv2_stage.default` (`$default`) in `infra/modules/app/main.tf`, Rule 6 |
| a-F6: `TODOS_TABLE` that doesn't fit `DATABASE` | Major | Fix | The spec now says that the dev server doesn't check the pair. Source: `decisions.md`, "`TODOS_TABLE` stays a separate setting" |
| b-F11: the Seed data and its IDs | Major | Fix | Rule 16 and step 6 now name `TODOS_SEED` and its fixed IDs. Source: `api/dev/seeds/todos.ts`, `GLOSSARY.md` (Seed) |
| a-F7: what counts as exactly `yes` | Major | Ask | Q2: A. Exactly `yes` after `readline` removes the line ending. No spaces removed. Closed input stops. Recorded in `decisions.md` (Seed Staging continues only on exactly `yes`), the Seed Staging steps, seam 3 and a new rule 14 scenario |
| b-F9: the default of `basic_auth_enabled`, and dev's configuration | Major | Ask | Q3: A. The default is `true`. Recorded in `decisions.md` (`basic_auth_enabled` defaults to `true`) and the app module's variable |
| a-F4, b-F7: cache headers for other files, and the two-pass sync | Major | Contest, as builder's discretion | Builder's Discretion, "Caching of the frontend", and "Everything else, the builder decides alone." |
| a-F5: rules without an automated seam | Major | Contest, as builder's discretion | The finding asks how to check rules. `decisions.md`, Verified Another Way, puts them in the manual check |
| a-F8: the KeyValueStore when the check is off | Major | Contest, as builder's discretion | The finding is about the code, with no rule about it. "Everything else, the builder decides alone." |
| a-F9: "within seconds" for a password change | Major | Contest | `decisions.md`, Rule 4, which the developer accepted. How long step 12 waits is builder's discretion |
| b-F2: a dot in an earlier segment, a trailing slash | Major | Contest | Function step 3 says "the last path segment". `/foo.bar/baz` and `/anything/` both have a last segment with no dot, so both get `index.html` |
| b-F5: the exit code after a typed line that isn't `yes`, how a rejected login is detected | Major | Contest, as builder's discretion | "Everything else, the builder decides alone." The prior art is `CREDENTIALS_ERROR_NAMES` in `api/dev/server.ts` |
| b-F6: Terraform exits 0 after `no`, so the chain uploads | Major | Contest | Terraform v1.16.5 exits with code 1 after `no` at the prompt (tested in a local config). The `&&` chain stops. The build doesn't call AWS, and a "No changes" plan shows no prompt |
| b-F8: `aws s3 sync` skips a changed `index.html` of the same size | Major | Contest | `aws s3 sync` also uploads a file whose local modification time is newer than the S3 object's. Each build writes `index.html` again |
| b-F10: the location of the `DATABASE` function, and the repository's use of it | Major | Contest, as builder's discretion | The location is the builder's choice. The spec says that `dynamoDbClientConfig` keeps its behavior |

## Round 2

- **Clean:** no
- **Reviewers:** a ran, b ran
- **Cost:** 78,584 tokens (a 40,237, b 38,347)
- **Note:** reviewer b returned its report in its reply and didn't write `round-02/reviewer-b.md`. The run's record shows that the Write tool was available, and that reviewer b never called it. The author saved the reply word for word to that path after the round.

| Finding | Severity | Group | Outcome |
| --- | --- | --- | --- |
| compare-1: `/api` with no slash (b "the spec doesn't say what the user sees"). Also b-F5. Reopened: the place of round 1's compare-1 fix | Blocker | Fix | Rule 5 now says that `<site>/api` shows the NotFound Page. Source: `decisions.md`, Rule 5 |
| compare-2: an unknown ID (b "the spec doesn't give the exact body or code") | Blocker | Fix | Rule 6 now names the 404 with the outcome `not_found`. Source: `decisions.md`, Rule 6 |
| compare-3: a failure part-way (a "the spec doesn't say", because a network error may have no AWS message). Also a-F3 | Blocker | Fix | Rule 17 and the Seed Staging steps now say "the error's own message" from the AWS SDK, which also reports network errors, and no counts. Source: `decisions.md`, Rule 17 |
| b-F2: errors before `yes` other than no login and no table | Major | Fix | Rule 17 and the steps now cover any other error, before or after `yes`: the error's message, exit code 1. Before `yes`, nothing is deleted. Source: `decisions.md`, Rule 17 ("It deletes nothing") |
| b-F4: the case of the `Basic` scheme. Reopened: the place of round 1's a-F3 fix | Major | Fix | Function step 1 now compares the scheme without regard to case. Source: RFC 7617 |
| b-F6: a rerun when the plan has "No changes" | Major | Fix | The deploy now names the `&&` chain and Terraform's exit codes: 1 after `no`, 0 after "No changes". Source: the round 1 test with Terraform v1.16.5, and Terraform's apply with no changes |
| b-F7: the per-request login message for `staging` | Major | Fix | `DATABASE=staging` now names both places that print `NOT_LOGGED_IN_MESSAGE`. Source: `api/dev/server.ts` |
| a-F1: the viewer protocol policy | Major | Ask | Q1: A. Both behaviors use `redirect-to-https`. Recorded in `decisions.md` (CloudFront redirects HTTP to HTTPS), the distribution in the spec, and a new rule 1 scenario, "Plain HTTP" |
| b-F1: the exit code after a line that isn't `yes` | Major | Contest | On the settled list (round 1, b-F5): builder's discretion |
| b-F3: Cache-Control for other files | Major | Contest | On the settled list (round 1, a-F4 and b-F7): builder's discretion |
| a-F2: the default behavior's cache policy and methods | Major | Contest | On the settled list (round 1, a-F4): builder's discretion |
| a-F4: behaviors with no seam and no manual step | Major | Contest | On the settled list (round 1, a-F5): `decisions.md`, Verified Another Way |
| b-F4: invalid UTF-8 after base64 | Major | Contest, as builder's discretion | The finding is about the code, with no rule about it. "Everything else, the builder decides alone." |
| b-F4: `/foo/` and `/.well-known` | Major | Contest | Function step 3 says "the last path segment". `/foo/` has an empty last segment with no dot. `.well-known` has a dot, so it goes to the bucket. Round 1 settled the trailing slash (b-F2) |

## Round 3

- **Clean:** no
- **Reviewers:** a ran, b ran
- **Cost:** 85,215 tokens (a 41,071, b 44,144)
- **Note:** reviewer b wrote that it "could not write the report file with my tools", and returned its report in its reply. The run's record shows that the Write tool was available, and that reviewer b never called it: no call was denied. The author saved the reply word for word to `round-03/reviewer-b.md`.

| Finding | Severity | Group | Outcome |
| --- | --- | --- | --- |
| compare-1, b-F1, a-F3: the unknown-ID PATCH has no body, so the API answers 400 before the 404 (b "the spec doesn't say") | Blocker | Fix | The scenario's Given now sends `{"completed":true,"version":1}`, in `SPEC.md` and `decisions.md`. Rule 6 now says that the API checks the body first. Source: `setTodoCompleted` and `readJsonBody` (`invalid_body`) |
| a-F5, b-F2: the status code of the HTTP redirect | Major | Fix | The distribution now names a 301 redirect. Source: CloudFront's `redirect-to-https`, which answers 301 |
| a-F5, b-F4: the AWS region of Seed Staging and the dev server | Major | Ask | Q1: B. `dynamoDbClientConfig("staging")` returns `{ region: "us-east-1" }`, and Seed Staging uses it. Recorded in `decisions.md` (`staging` always uses the region `us-east-1`), the Seed Staging steps, `DATABASE=staging` and seam 4 |
| a-F2: the exit code after "Stopped. Nothing changed." | Major | Contest | On the settled list (round 1, b-F5) |
| a-F1, b-F2: rules with no seam, the redirect among them | Major | Contest | On the settled list (round 1, a-F5) |
| a-F4, b-F5: cache headers for other files, and the two-pass sync | Major | Contest | On the settled list (round 1, a-F4 and b-F7) |
| b-F3: no fallback if the browser doesn't show the sign-in box for the app's own requests | Major | Contest | Browsers show the Basic sign-in box for a same-origin XHR or fetch request that gets 401 with `WWW-Authenticate: Basic`. Rule 4 relies on this, and step 12 of the manual check confirms it |
| b-F4: how Seed Staging detects a rejected login | Major | Contest | On the settled list (round 1, b-F5) |
| b-F6: non-ASCII in base64, a repeated header, extra spaces after `Basic` | Major | Contest, as builder's discretion | On the settled list for non-ASCII (round 2). The others are about the code, with no rule about them |

## Outcome

- **Stopped after round 3:** the developer chose to stop at the round limit. No Blocker or Major finding is open. Every finding is fixed, answered or contested.
- **Totals:** Fix 22, Ask 4, Contest 22, Decline 0.
- **Next step:** `/forge:to-tickets`.

## Settled list

- compare-4, Rules 9 to 13 in reviewer b's predictions: contested, the rule text states each Then.
- a-F4, b-F7, cache headers and the two-pass sync: contested, builder's discretion.
- a-F5, rules without an automated seam: contested, `decisions.md` Verified Another Way.
- a-F8, the KeyValueStore when the check is off: contested, builder's discretion.
- a-F9, "within seconds": contested, `decisions.md` Rule 4.
- b-F2, a dot in an earlier segment and a trailing slash: contested, function step 3.
- b-F5, the exit code after a non-`yes` line and the login detection: contested, builder's discretion.
- b-F6, Terraform's exit code after `no`: contested, Terraform exits 1.
- b-F8, `aws s3 sync` and a same-size file: contested, sync compares modification times too.
- b-F10, the location of the `DATABASE` function: contested, builder's discretion.
- Round 2, b-F4, invalid UTF-8 after base64: contested, builder's discretion.
- Round 2, b-F4, `/.well-known`: contested, function step 3 ("the last path segment").
- Round 3, b-F3, no fallback for the sign-in box: contested, browsers show the box for a same-origin request with a Basic challenge.
- Round 3, b-F6, a repeated header and extra spaces after `Basic`: contested, builder's discretion.
