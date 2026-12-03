# Spec review: reviewer a

## Paraphrase

I would build Google sign-in for the to-do list.

- **Infra.** Terraform adds a Cognito user pool, app client and custom domain per Environment, with Google as the only provider. An API Gateway JWT authorizer guards the five todos routes. Lambda reads `sub` from the authorizer claims and uses it as the owner ID, in place of `DEMO_OWNER_ID`.
- **Dev server.** Locally, the Express dev server decodes the bearer token and checks `exp`, with no signature check. A setting that only `api/dev/` reads makes it use `e2e-user` for every request.
- **Front end.** `react-oidc-context` and `oidc-client-ts` run the sign-in. The User is stored in `localStorage`. New pages: `/sign-in`, `/auth/callback` and `/privacy`. The Home header gets an avatar and a "Sign out" button.
- **Sign-out.** It clears the query cache, deletes the tokens, revokes the refresh token and goes to Cognito `/logout`.
- **Seed.** `SEED_OWNER_ID` becomes required for `db:reset` and `seed:staging`.
- **Other parts.**
  - Staging loses its password and gets an `X-Robots-Tag: noindex` viewer-response function.
  - WAF rate rules and the CloudFront Free plan.
  - An SES email forwarder.
  - The deploy-role policy changes.

Every Then cell in the scenario tables is empty. The spec says the rules come from `decisions.md`, and the builder does not get that file. The predictions below use only the spec.

## Predictions

| Rule | Scenario | Predicted Then |
| --- | --- | --- |
| 1 | Signed out, opens the to-do screen | Redirect to `/sign-in`. The spec doesn't say whether the replace or push history entry is used, or whether the return path is kept. |
| 1 | Signed out, unknown address | The spec doesn't say: the Sign-in Page or the NotFound page? |
| 2 | The click | Browser goes to the Cognito domain's authorize endpoint with the Google provider. The spec doesn't say the exact parameters, or what the e2e `page.route` asserts (URL pattern, `identity_provider`, `redirect_uri`). |
| 2 | The return | Token exchange, then the to-do screen at `/`. The spec doesn't say whether the original path is restored. |
| 3 | Signed in, opens the Sign-in Page | Redirect to `/`. Inferred. |
| 4 | Canceled at Google | Error text "Could not sign you in. Try again." on the Sign-in Page. The spec doesn't say whether the URL changes to `/sign-in` or stays on the callback. |
| 4 | The token request fails | Same text, presumably. The spec doesn't say. |
| 4 | A wrong `state` | Same text, presumably. The spec doesn't say whether the token request is made. |
| 4 | Another click | Sign-in restarts, presumably. The spec doesn't say whether the error is cleared first. |
| 5 | Reload | Stays on the to-do screen with the list. The spec doesn't say whether a Loader shows meanwhile. |
| 5 | New tab | Same as the reload. |
| 7 | Refresh token expired | Sign-in Page. The spec doesn't say whether "Your session ended. Sign in again." shows, or whether the stored User is cleared. |
| 7 | Cognito can't be reached | The spec doesn't say. Is the User signed out or kept? Does the same text show? |
| 8 | A name | Avatar "A". Tooltip "Ana Lima · ana@example.com". Accessible name "Signed in as Ana Lima" (from DESIGN.md). |
| 8 | A lowercase name | The spec doesn't say whether the letter is "b" or "B". |
| 8 | No name | The spec doesn't say the letter ("C"?), the tooltip, or the accessible name. |
| 9 | Sign out | The spec doesn't say the final landing page, or whether the cache clear, the revoke and `/logout` are observable in order. |
| 9 | The revoke request fails | The spec doesn't say. Does sign-out go on to `/logout`? Does it show an error? |
| 9 | After signing out | Sign-in Page, presumably. |
| 11 | List | Only Ana's Todos. |
| 11 | Create | Created under Ana's `sub`. |
| 11 | Complete another User's Todo | The spec doesn't say: `404 not_found` or another code? Today's behavior is unknown from the spec. |
| 11 | Delete another User's Todo | The spec doesn't say. Is the answer `204` (idempotent) or `404`? |
| 11 | Clear Completed | Only Ana's one Todo is deleted, and the count is 1. Bob's stays. |
| 12 | First sign-in | `GET` answers an empty list, and the empty-state UI shows. |
| 13 | Loading the list | The spec doesn't say whether the session ends, the redirect goes to `/sign-in`, the text "Your session ended. Sign in again." shows, or the "Could not load your todos." Alert shows. |
| 13 | A change | The spec doesn't say. The pop-up from invariant 3 is not wanted ("Don't copy: the pop-up message"), but the outcome is not stated. |
| 14/15 | Signed out | The policy page shows. The spec doesn't say what the page header shows. |
| 14/15 | Signed in | The policy page shows. The footer link reads "Back to todos". |
| 14/15 | The footer link | Goes to `/privacy`. The spec doesn't say whether it opens in the same tab. |
| 14/15 | Back, signed out | The spec doesn't say the link text or its target. Presumably "Back to sign in" at `/sign-in`, but this is a guess. |
| 14/15 | Back, signed in | "Back to todos" goes to `/`. |
| 16 | A valid token | The handler runs with `sub` 7c1e9a52-…. |
| 16 | No header | `401`. The spec doesn't say the body ("matches API Gateway's": presumably `{"message":"Unauthorized"}`). |
| 16 | Expired | `401`, same body. |
| 16 | Not a token | `401`, same body. |
| 17 | With a token | The `sub` is `e2e-user`. |
| 17 | No token | The spec doesn't say whether it is `401` or `e2e-user`. Implementation says "ignores the token", so `e2e-user`. Seam 3 says "Seam 1 also shows the No token case", which is ambiguous. |
| 17 | An unknown value | The spec doesn't say: normal mode, or the dev server refuses to start? |
| 18 | Reset with the setting | Demo Todos are written under `7c1e9a52-…`. |
| 18 | Reset without the setting | The spec doesn't say. "Required" suggests an error, but the message and the exit code are missing. |
| 18 | An empty value | The spec doesn't say. Presumably the same error as missing. |
| 18 | Seed Staging without the setting | The spec doesn't say. Presumably the same error. |
| 18 | Seed Staging keeps other Users' Todos | The 3 Todos of sub-bob stay. The 2 demo-owner and 4 owner Todos are deleted. The new Demo Todos are written under `SEED_OWNER_ID`. |
| 19 | The function | Same response, plus `x-robots-tag: noindex`. Existing headers are kept. |

## Findings

### F1 - Blocker - Every Then column is empty, and the source (`decisions.md`) is not available to the builder

- **Where:** Behavior, the intro of every rule, and the opening line "The rules come from `decisions.md`".
- **Problem:** All scenario Then cells are blank. Several rules (6, 10, 20, 21 to 24) have no table. The builder must reconstruct the expected behavior from fragments. The spec says the rules come from a file that the builder will not read.
- **Why it matters:** Each builder invents the redirects, texts and outcomes (see F2 to F9). The tests cannot assert "literal values", as Testing Decisions requires.

### F2 - Blocker - Signed-out unknown address

- **Where:** Rule 1, "Signed out, unknown address".
- **Problem:** The spec doesn't say whether `/nothing-here` shows the Sign-in Page or the NotFound page. Is the guard on every route, or only on `/`? Which routes are public? `/privacy`, `/sign-in` and `/auth/callback` are public. Nothing is said about the others.
- **Why it matters:** One builder guards all routes. Another guards only the Home Page. The existing `not-found.spec.ts` result differs between them.

### F3 - Blocker - Error texts: which text, where, and what happens to the URL

- **Where:** Rules 4, 7 and 13. "The new texts" in the Behavior intro.
- **Problem:** Two new texts exist: "Could not sign you in. Try again." and "Your session ended. Sign in again." The spec doesn't map them to the scenarios. Rule 4 has three failure kinds, and rules 7 and 13 each end a session. The place is unclear (a red Alert on the Sign-in Page?). The spec doesn't say whether `/auth/callback` redirects to `/sign-in` (so the error survives a reload), or renders the error itself. It doesn't say whether the error is cleared on "Another click". Rule 7's "network error" case could keep the User signed in (the failure is transient) or clear the User.
- **Why it matters:** Builders ship different texts, URLs and state clearing. The e2e assertions differ.

### F4 - Major - Post-sign-in destination and deep links

- **Where:** Scope item 3 ("comes back to the to-do screen"), Rules 1 and 2.
- **Problem:** Is the destination always `/`, or the address that the person first opened? The to-do screen is only `/` today. The spec doesn't say whether the Sign-in Page and the callback replace the history entry.
- **Why it matters:** This is only visible once more protected routes exist. It also affects the back button after sign-in.

### F5 - Major - Rule 2's "click" has no observable result

- **Where:** Rule 2, "The click", and Testing Decisions seam 1.
- **Problem:** The e2e test "catches the trip with `page.route`". The spec doesn't say which URL, parameters (`identity_provider=Google`, `redirect_uri`, `scope`, PKCE parameters, `state`), or which fake Cognito domain value the e2e config sets. The sign-out URL and the `/logout` parameters (`client_id`, `logout_uri`) are also not given. The "return" scenario needs a `state` that the test stored, but the format of the library's stored state is not given.
- **Why it matters:** The builder can't write the `page.route` matchers or the fake env values without guessing. The Open Question 2 about deployed callback and sign-out URLs affects Terraform and is still open.

### F6 - Major - Avatar edge cases

- **Where:** Rule 8, with `design/DESIGN.md` line 49.
- **Problem:** The design gives "the first letter of the name". The spec doesn't say whether the letter is upper-cased ("bob stone"). For "No name" it doesn't say the letter (the email's first letter?), the tooltip ("<name> · <email>" with no name) or the accessible name "Signed in as <name>".
- **Why it matters:** The three scenarios exist for exactly these cases. Builders will pick different values.

### F7 - Major - Sign-out flow details

- **Where:** Rule 9 and Implementation Decisions.
- **Problem:** The revoke failure should not block the sign-out, but the spec doesn't say that. Does the browser still go to `/logout`? What is the landing page after `/logout` (`http://localhost:9000/sign-in` locally, and the deployed URL is open)? Does the person see any message? What does "After signing out: opens `/`" show? Is it the Sign-in Page with no flash of the to-do list?
- **Why it matters:** Two builders could ship a failure that traps the person on the to-do screen, or one that skips the Cognito session end.

### F8 - Major - Rule 13 behavior on `401`

- **Where:** Rule 13 and Prior Art ("Don't copy: the pop-up message").
- **Problem:** "A `401` ends the session" has no statement of what the person sees: the Sign-in Page, with "Your session ended" or not? Is the Cognito session also ended, or only the stored User cleared? Does a `401` on a mutation roll back the optimistic state? Is the query cache cleared? Does the list's "Could not load your todos." Alert flash first? Is there a retry? Invariant 3 says failed changes show the pop-up, which clashes with "Don't copy the pop-up message" for `401`.
- **Why it matters:** The pop-up and the redirect can both appear, or neither.

### F9 - Major - Cross-User access outcomes

- **Where:** Rule 11 ("Complete another User's Todo", "Delete another User's Todo").
- **Problem:** The Repository's current behavior for a missing item is not stated in the spec. The spec doesn't say whether the answer is `404`, `204`, `version_conflict` or something else. Invariant 1 forbids new responses, so one of the existing ones must apply.
- **Why it matters:** The unit tests assert the owner ID, but builders must still choose the response so that another User's Todo existence stays hidden.

### F10 - Major - E2e setting: name, unknown value and no-token result

- **Where:** Rule 17 and Open Question 1. Testing seam 3.
- **Problem:** The name is an open question, but the scenarios use `DEV_AUTH=e2e`. An unknown value (`yes`) has no stated result (normal mode, or a start error). "No token" is `e2e-user` under the implementation text, but seam 3 says it "returns the claims or the `401`", which conflicts.
- **Why it matters:** The unit-tested function's contract differs between builders. The spec itself leaves it open.

### F11 - Major - Dev server `401` body and token rules

- **Where:** Rule 16.
- **Problem:** "The `401` body matches API Gateway's" is stated, but the body is not given. Does a token that is not the access token type (an ID token), a missing `sub`, or a missing `exp` count? Does `exp` use a clock-skew allowance? Is a header with a scheme other than `Bearer` a `401`?
- **Why it matters:** The unit test checks literal values, so the body must be known.

### F12 - Major - Seed `SEED_OWNER_ID` failure behavior

- **Where:** Rule 18 and "The Seed".
- **Problem:** "Required" has no defined failure: the message, the exit code, and whether an empty value counts as missing. The warning text for `seed:staging` "names the two owner IDs", but its wording, and whether the yes/no prompt stays, is not said. If `SEED_OWNER_ID` equals `"demo-owner"`, one ID is listed twice.
- **Why it matters:** The tests in `api/tests/database/seed-staging.test.ts` need literal values.

### F13 - Major - Privacy Policy Page links for signed-out visitors

- **Where:** Rules 14 and 15.
- **Problem:** The footer link text and target for a signed-out person ("Back to sign in"?) is not given. Only the signed-in text "Back to todos" is. Whether the Sign-in Page's "Privacy Policy" link opens in the same tab is unstated. `privacy-policy.md` is named but is not in the starting points, and the spec doesn't say where the file is.
- **Why it matters:** Rules 14 and 15 are tested by e2e on literal values.

### F14 - Major - Loading state vs. redirect during the stored-User load

- **Where:** Rule 5 and Builder's Discretion ("While the library loads the stored User").
- **Problem:** A Loader shows where the card goes, but only for the Sign-in Page. For the to-do screen on reload, it is unclear whether a signed-in reload shows the Loader or a flash of the Sign-in Page. Also, "a stored User whose access token expired a minute ago" on startup (rule 7) means the renewal runs before the first todos request. The order is not stated.
- **Why it matters:** The e2e test timing, and the risk of a first request that carries an expired token.

### F15 - Major - Open Questions block the build

- **Where:** Open Questions 1 to 4.
- **Problem:** The deployed callback and sign-out URLs (Terraform), the `frontend/.env.local` setup step, and the sample-event `sub` for `pnpm invoke` are open. Each is a decision the builder faces, and the spec gives only candidates. The sample events carry no `sub` today, and `invoke` would fail with the new handlers.
- **Why it matters:** The builder guesses the values. Open Question 3 also leaves the first-time checklist incomplete, against the claim in Builder's Discretion that the checklist is complete.

### F16 - Major - Rules without a Then or a seam

- **Where:** Rules 6, 10, 20 and 21 to 24.
- **Problem:** These rules say "Verified another way". Rules 21 to 24 do have a vitest seam (6), but no scenarios. The forwarder's rules have no table: the verdict handling, the Reply-To when the sender has no name, multi-recipient messages, and bounces for other addresses (done by SES recipient filter, not by the function). "Keeps the subject and the body as they are" and attachments are not covered.
- **Why it matters:** The vitest tests of seam 6 need literal inputs and outputs.

### F17 - Major - Design file path

- **Where:** Scope item 5, Rule 8, Invariants and the Implementation Decisions.
- **Problem:** The spec cites `design/DESIGN.md`. In the repo, the file is at `docs/planning/google-login/design/DESIGN.md`. The spec's "Starting points" does not list it. `privacy-policy.md`, `e2e-without-cognito.md`, `decisions.md`, and `questions-round-06.md` are cited the same way.
- **Why it matters:** A builder with only the spec's listed paths can't find the design values (sizes, text, tooltip format).
