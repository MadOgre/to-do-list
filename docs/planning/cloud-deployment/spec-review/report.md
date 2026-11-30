# Spec review: cloud-deployment

## Round 1

- **Clean:** no
- **Reviewers:** a ran, b ran
- **Cost:** 72,183 tokens (a 38,257, b 33,926)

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
| a-F7: what counts as exactly `yes` | Major | Ask | Q2 |
| b-F9: the default of `basic_auth_enabled`, and dev's configuration | Major | Ask | Q3 |
| a-F4, b-F7: cache headers for other files, and the two-pass sync | Major | Contest, as builder's discretion | Builder's Discretion, "Caching of the frontend", and "Everything else, the builder decides alone." |
| a-F5: rules without an automated seam | Major | Contest, as builder's discretion | The finding asks how to check rules. `decisions.md`, Verified Another Way, puts them in the manual check |
| a-F8: the KeyValueStore when the check is off | Major | Contest, as builder's discretion | The finding is about the code, with no rule about it. "Everything else, the builder decides alone." |
| a-F9: "within seconds" for a password change | Major | Contest | `decisions.md`, Rule 4, which the developer accepted. How long step 12 waits is builder's discretion |
| b-F2: a dot in an earlier segment, a trailing slash | Major | Contest | Function step 3 says "the last path segment". `/foo.bar/baz` and `/anything/` both have a last segment with no dot, so both get `index.html` |
| b-F5: the exit code after a typed line that isn't `yes`, how a rejected login is detected | Major | Contest, as builder's discretion | "Everything else, the builder decides alone." The prior art is `CREDENTIALS_ERROR_NAMES` in `api/dev/server.ts` |
| b-F6: Terraform exits 0 after `no`, so the chain uploads | Major | Contest | Terraform v1.16.5 exits with code 1 after `no` at the prompt (tested in a local config). The `&&` chain stops. The build doesn't call AWS, and a "No changes" plan shows no prompt |
| b-F8: `aws s3 sync` skips a changed `index.html` of the same size | Major | Contest | `aws s3 sync` also uploads a file whose local modification time is newer than the S3 object's. Each build writes `index.html` again |
| b-F10: the location of the `DATABASE` function, and the repository's use of it | Major | Contest, as builder's discretion | The location is the builder's choice. The spec says that `dynamoDbClientConfig` keeps its behavior |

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
