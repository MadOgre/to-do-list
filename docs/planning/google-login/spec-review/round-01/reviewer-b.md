# Spec review: reviewer b

## Paraphrase

I would add Google sign-in through Cognito (one pool, client and custom domain per Environment). The front end gets `/sign-in`, `/auth/callback` and `/privacy` pages and a guard on the to-do screen. It uses `react-oidc-context` with tokens in `localStorage`. An Authorization interceptor sends the access token. A 401 or a failed renewal ends the session. The Home header gets an avatar and a "Sign out" button. Sign out clears the query cache, deletes the tokens, revokes the refresh token and visits Cognito `/logout`.

In AWS, API Gateway's JWT authorizer guards the five todos routes, and Route Handlers read `sub` as the owner. The Express dev server decodes the token with no signature check. An e2e setting makes every request `e2e-user`. The Seed requires `SEED_OWNER_ID`. Staging loses its password and gets a viewer-response `noindex` function. Both distributions get a WAF rate rule and the Free plan. An SES forwarder for `admin@` goes in `infra/account/`.

## Predictions

| Rule | Scenario | Predicted Then |
| --- | --- | --- |
| 1 | Signed out, opens `/` | Redirect to `/sign-in`, which shows the Sign-in Page. |
| 1 | Signed out, unknown address | The spec doesn't say: Not Found page, or Sign-in Page? |
| 2 | The click | The spec doesn't say: the exact trip to Cognito (`/oauth2/authorize` with `identity_provider=Google`, which parameters?) and whether "no Cognito page" means the browser goes straight on to Google. |
| 2 | The return | Browser lands on `/` with the code and state removed, and the list shows. The spec doesn't say whether it returns to the originally requested page. |
| 3 | Signed in opens `/sign-in` | Probably redirect to `/`. The spec doesn't say. |
| 4 | Canceled at Google | Error "Could not sign you in. Try again." The spec doesn't say which URL the person is on, or whether the stored state is kept. |
| 4 | The token request fails | Same text, presumably. |
| 4 | A wrong state | Same text, presumably. |
| 4 | Another click | The spec doesn't say: does the error clear, and does the click start a new trip? |
| 5 | Reload / New tab | The to-do screen shows with no redirect to Cognito or the Sign-in Page. |
| 7 | Both scenarios | Sign-in Page. The spec doesn't say whether it shows "Your session ended. Sign in again." for both, and whether the stored User is deleted. |
| 8 | A name | Initials "AL", presumably. The spec doesn't say how initials are made. |
| 8 | A lowercase name | The spec doesn't say: "BS" or "bs"? |
| 8 | No name | The spec doesn't say: first letter of the email ("C")? |
| 9 | Sign out | The spec doesn't say what the person sees at the end (Sign-in Page at `/sign-in`, presumably). |
| 9 | The revoke request fails | The spec doesn't say: does the sign-out go on, or stop with an error? |
| 9 | After signing out | Sign-in Page. |
| 11 | List | Only Ana's Todos. |
| 11 | Create | A Todo with Ana's `sub` as `owner_id`. |
| 11 | Complete another User's Todo | `404 not_found` (the repository returns `not_found`). The spec doesn't say it. |
| 11 | Delete another User's Todo | The spec doesn't say: success status, or 404? Check the current delete handler's behavior. |
| 11 | Clear Completed | Only Ana's completed Todo goes. Bob's stays. |
| 12 | First sign-in | An empty list. |
| 13 | Loading the list | The spec doesn't say: Sign-in Page with "Your session ended. Sign in again."? |
| 13 | A change | The spec doesn't say: the pop-up or the sign-in redirect? |
| 14/15 | Signed out `/privacy` | The policy shows. |
| 14/15 | Signed in `/privacy` | The policy shows. |
| 14/15 | The footer link | Goes to `/privacy`. |
| 14/15 | Back, signed out | The spec doesn't say where: `/sign-in`? |
| 14/15 | Back, signed in | "Back to todos", goes to `/`. |
| 16 | A valid token | Claims with `sub` 7c1e9a52-..., and the handler runs. |
| 16 | No header | `401`. The spec doesn't give the body. |
| 16 | Expired | `401`. |
| 16 | Not a token | `401`. |
| 17 | With a token | `sub` is `e2e-user`. |
| 17 | No token | `sub` is `e2e-user`. |
| 17 | An unknown value | The spec doesn't say: ignored (normal mode), or the server fails at start? |
| 18 | Reset with the setting | Demo Todos under 7c1e9a52-.... |
| 18 | Reset without the setting | The spec doesn't say the error: fail, with what message? |
| 18 | An empty value | The spec doesn't say: treated like unset, presumably. |
| 18 | Seed Staging without the setting | The spec doesn't say: fail, presumably. |
| 18 | Seed Staging keeps others | Deletes the 2 and 4 Todos. Keeps the 3 of `sub-bob`. Then writes Demo Todos. |
| 19 | The function | The response gets `x-robots-tag: noindex`. Status and `content-type` stay. |

## Findings

### F1 - Blocker - Behavior of unknown, sign-in and callback addresses is undefined

- **Where:** Rules 1, 2, 3, 4.
- **Problem:** The spec doesn't say what `/nothing-here` shows when signed out (Not Found or Sign-in Page). It doesn't say where the person lands after sign-in (always `/`, or the page they asked for). It doesn't say what a signed-in person sees on `/sign-in`. It doesn't say which URL shows the error after a failed callback (stay on `/auth/callback`, or `/sign-in`). It doesn't say what "Another click" does to the error.
- **Why it matters:** Two builders ship different redirects. The e2e tests assert URLs, so they would differ.

### F2 - Blocker - Error texts are not mapped to scenarios

- **Where:** Behavior intro, Rules 4, 7, 13.
- **Problem:** Two texts exist ("Could not sign you in. Try again.", "Your session ended. Sign in again."). The spec doesn't say which scenario shows which, where they appear, or whether Rule 7's network error and Rule 13's two scenarios show "Your session ended". Rule 13's "A change" case also leaves open whether the existing pop-up (Invariant 3) shows too.
- **Why it matters:** The builder guesses. The Then values are literal text.

### F3 - Major - Avatar initials and the sign-out outcome have no rule

- **Where:** Rule 8, Rule 9.
- **Problem:** The spec doesn't say how the avatar text is built from the name or the email (first letters, case, how many). The spec doesn't say the end state of "Sign out", or what happens if the revoke fails (continue to `/logout`, or stop).
- **Why it matters:** The scenarios differ in the case of the name and in a missing name. Builders ship different initials and different failure handling.

### F4 - Major - Dev server `401` body and the unknown e2e value

- **Where:** Rules 16, 17.
- **Problem:** The "401 body matches API Gateway's" statement gives no body. The spec doesn't say what `DEV_AUTH=yes` does (ignored, or the server refuses to start). It doesn't say how a non-JWT, malformed-payload or missing `sub` token is treated. Open Question 1 leaves the setting's name open, although the spec says it chooses it.
- **Why it matters:** The unit tests of the exported function need literal values.

### F5 - Major - Seed edge cases have no outcome

- **Where:** Rule 18, Implementation Decisions "The Seed".
- **Problem:** "SEED_OWNER_ID is required" has no error message, and no exit behavior. The empty value is not said to equal unset. Seed Staging's warning text is only partly specified.
- **Why it matters:** Tests of the Seed functions need a defined result.

### F6 - Major - Rule 11 other-User scenarios lack values

- **Where:** Rule 11.
- **Problem:** `PATCH` on another User's Todo presumably gives `404 not_found`, but the spec doesn't say it. `DELETE` on a missing Todo has no stated status. Is it a no-op `204`, or `404`?
- **Why it matters:** Builders pick different status codes and the unit tests differ.

### F7 - Major - Open Questions block the build

- **Where:** Open Questions 2, 3, 4.
- **Problem:** The deployed callback and sign-out URLs, the `frontend/.env.local` setup and the `sub` in the sample events are open. The spec still says the deployed app needs working clients, `pnpm dev` uses Staging, and `pnpm invoke` needs a `sub`.
- **Why it matters:** A deployed sign-in fails with the wrong URL. The builder guesses the values.

### F8 - Major - Back link and `/privacy` for signed-out users

- **Where:** Rules 14 and 15.
- **Problem:** The signed-out "Back" link's label and target are not stated (`/sign-in`?). The signed-in link is "Back to todos".
- **Why it matters:** The scenarios have no checkable value.
