# Spec review: reviewer a

## Paraphrase

I would build Google sign-in end to end.

- **Terraform:** a Cognito user pool, app client and custom domain per Environment, with Google as the only provider. An API Gateway JWT authorizer sits on every todos route.
- **Lambda:** a tool function reads `sub` from `requestContext.authorizer.jwt.claims`. Each of the five Route Handlers passes it as the Owner, in place of `DEMO_OWNER_ID`.
- **Dev server:** it decodes the JWT without checking the signature and checks `exp`. It answers `401 {"message":"Unauthorized"}` on a bad token. `DEV_AUTH=e2e` makes every request `e2e-user`. Any other value stops the server at start.
- **Front end:** `/sign-in`, `/auth/callback` and `/privacy`, plus a guard on `/`. It uses `oidc-client-ts` and `react-oidc-context`, with the stored User in `localStorage`. The header gets an avatar and a "Sign out" control. Sign out clears the query cache, revokes the refresh token, deletes the User and goes to Cognito `/logout`. A `401` or a failed renewal deletes the User and sends the person to `/sign-in` with "Your session ended. Sign in again."
- **Seed commands:** they require `SEED_OWNER_ID`.
- **Infra:** the Staging Password goes. A viewer-response function adds `noindex` on Staging. A WAF rate rule and the Free plan go on both distributions. An SES forwarder for `admin@` goes in `infra/account/`.

## Predictions

| Rule | Scenario | Predicted Then |
| --- | --- | --- |
| 1 | Signed out, opens `/` | Redirect to `/sign-in`, with no `/api/todos` request made first. The Sign-in Page shows no error text (assumed). |
| 1 | Signed out, unknown address | The existing NotFound page shows at `/nothing-here`, with no redirect. |
| 2 | The click | The browser goes to `https://<VITE_COGNITO_DOMAIN>/oauth2/authorize?...`, with `identity_provider=Google`, `response_type=code`, `code_challenge`, `code_challenge_method=S256`, `redirect_uri=http://localhost:9000/auth/callback`, `client_id`, `scope` and `state`. |
| 2 | The return | The code is exchanged, the User is stored, and the browser lands on `/` with a clean address. The to-do screen shows. |
| 3 | Signed in, opens `/sign-in` | Redirect to `/`. |
| 4 | Canceled at Google | `/sign-in` shows "Could not sign you in. Try again." No User is stored. |
| 4 | The token request fails | Same as above. |
| 4 | A wrong `state` | Same as above, and no token request is sent. |
| 4 | Another click | A new authorize trip starts as in rule 2. Whether the error text is cleared first is unclear. |
| 5 | Reload | The to-do screen shows, and no request goes to Cognito. |
| 5 | New tab | Same. |
| 7 | The refresh token expired | The User is deleted, the address is `/sign-in`, and the page shows "Your session ended. Sign in again." What triggers the renewal is unclear (see F2). |
| 7 | Cognito can't be reached | Same as above. |
| 8 | A name | Avatar "A". Accessible name "Signed in as Ana Lima". Tooltip "Ana Lima · ana@example.com". |
| 8 | A lowercase name | Avatar "B". Accessible name "Signed in as bob stone". Tooltip "bob stone · bob@example.com". |
| 8 | No name | Avatar "C". Accessible name "Signed in as cara@example.com". Tooltip "cara@example.com". |
| 9 | Sign out | A `POST` goes to `/oauth2/revoke` with the refresh token. The User is deleted and the cache is cleared. The browser goes to `/logout?client_id=...&logout_uri=http://localhost:9000/sign-in`. It returns to `/sign-in` with no error text. |
| 9 | The revoke request fails | The same steps happen, and the logout trip still occurs. |
| 9 | After signing out | `/` redirects to `/sign-in`. Whether it shows "Your session ended" is unclear (see F4). |
| 11 | List | Only Ana's Todos. |
| 11 | Create | The Todo is stored under Ana's `sub`, and the usual success response comes back. |
| 11 | Complete another User's Todo | `404` with outcome `not_found`. Bob's Todo is unchanged. |
| 11 | Delete another User's Todo | `204`. Bob's Todo is unchanged. |
| 11 | Clear Completed | Only Ana's completed Todo is deleted (count 1). Bob's stays. |
| 12 | First sign-in | `GET` returns `[]`. The exact body shape comes from `common`. |
| 13 | Loading the list | The User is deleted, the address is `/sign-in`, and the page shows "Your session ended. Sign in again." |
| 13 | A change | Same as above, with no pop-up message. |
| 14/15 | Signed out | `/privacy` shows the policy, and its footer link reads "Back to sign in" and goes to `/sign-in`. |
| 14/15 | Signed in | `/privacy` shows the policy, and its footer link reads "Back to todos" and goes to `/`. |
| 14/15 | The footer link | The browser goes to `/privacy`. |
| 14/15 | Back, signed out | The browser goes to `/sign-in`. |
| 14/15 | Back, signed in | The browser goes to `/`. |
| 16 | A valid token | The handler runs with Owner `7c1e9a52-…`. |
| 16 | No header | `401 {"message":"Unauthorized"}`, and the handler doesn't run. |
| 16 | Expired | Same `401`. |
| 16 | Not a token | Same `401`. |
| 17 | With a token | The handler runs with Owner `e2e-user`. |
| 17 | No token | The handler runs with Owner `e2e-user`. |
| 17 | An unknown value | The dev server exits at start, with an error that names `DEV_AUTH` and `e2e`. |
| 18 | Reset with the setting | The Demo Todos are written under `7c1e9a52-…`. |
| 18 | Reset without the setting | The command stops with "SEED_OWNER_ID must be set in the root .env (see .env.example)", before it changes a table. |
| 18 | An empty value | Same as above. |
| 18 | Seed Staging without the setting | Same message. It stops before the warning and the yes. |
| 18 | Seed Staging keeps other Users' Todos | The 2 `demo-owner` Todos and the 4 `SEED_OWNER_ID` Todos are deleted. The Demo Todos are written under `SEED_OWNER_ID`. The 3 `sub-bob` Todos stay. |
| 19 | The function | It returns the same response, with status `200` and `content-type` unchanged, plus `x-robots-tag: noindex`. |

## Findings

### F1 - Major - "Valid JWT" in the dev server is not defined

- **Where:** Rule 16, and Testing seam 3.
- **Problem:** The spec doesn't say what counts as "a value that isn't a JWT". It doesn't cover a header without the `Bearer ` prefix, a different scheme case, or a token with the wrong number of segments or bad base64/JSON. It doesn't cover a non-string or empty `sub`, or a non-numeric `exp`. It doesn't say whether the real e2e fake token `e2e-token` is rejected when `DEV_AUTH` is not set.
- **Why it matters:** Two builders would accept or reject different edge inputs. The unit test of the exported function would then differ between them.

### F2 - Major - What triggers the renewal in Rule 7 is unspecified

- **Where:** Rule 7 scenarios, and Rules 5 and 6.
- **Problem:** The Given is a stored User with an access token that expired a minute ago. The spec doesn't say what the person does or when the renewal request fires: on page load, on the first API call, or on the silent-renew timer. The success case is also uncovered. With an expired access token and a valid refresh token, a load should renew and continue. Rule 5 covers only a still-valid token.
- **Why it matters:** A builder can't write the e2e test. Two builders could ship an immediate redirect on load, or a redirect only after a `401`. The user could then see the to-do screen briefly.

### F3 - Major - The error text's lifetime and the choice between the two texts

- **Where:** Rules 4, 7, 9 and 13.
- **Problem:** The spec doesn't say when the Sign-in Page's message disappears. It doesn't say if a reload clears it, or if a click clears it before the redirect. It doesn't say how the page passes "Could not sign you in" versus "Your session ended" when the address is just `/sign-in`. It doesn't say what shows if both could apply.
- **Why it matters:** One builder could use router state that is gone after a reload. Another could use a query parameter, and that would break the address `/sign-in`.

### F4 - Major - After sign out, `/` shows which message?

- **Where:** Rule 9 scenario "After signing out".
- **Problem:** The Then is not derivable. Rule 1 says a signed-out person goes to `/sign-in`. Rule 7 says a missing session shows "Your session ended". Rule 9 says the Sign-in Page shows no error text after the return. The spec doesn't say if a signed-out `/` redirect ever shows a message. It doesn't say what happens to the address and the message after the sign-out round trip.
- **Why it matters:** Builders could show different text. The e2e assertion differs.

### F5 - Major - Malformed `/auth/callback` visits

- **Where:** Rules 2 and 4.
- **Problem:** The spec doesn't cover opening `/auth/callback` with no query, or with `code` but no stored state or PKCE verifier (a second tab, or a reload of the callback). It doesn't cover `error` with a different code, or a callback while already signed in. Rule 4's "Every failure" sentence is vague about these. "Already signed in, then a callback" is also undefined.
- **Why it matters:** Builders could show an error or redirect to `/` or `/sign-in`, and the result differs.

### F6 - Major - Seed Staging "keeps other Users' Todos" doesn't say what is written

- **Where:** Rule 18, and the Seed paragraph.
- **Problem:** The Then isn't stated. After the yes, it is unclear whether the 4 `SEED_OWNER_ID` Todos are replaced by the Demo Todos. The warning's wording is not given beyond "names the two owner IDs". The exit state when `SEED_OWNER_ID` equals `"demo-owner"` is undefined. The "stops" behavior for `db:reset` doesn't give an exit code or output stream.
- **Why it matters:** The test in `api/tests/database/seed-staging.test.ts` can't use literal values, and builders differ.

### F7 - Major - Rule 11 on the Clear Completed response and Create

- **Where:** Rule 11.
- **Problem:** The "Then" depends on existing response shapes. The spec doesn't say what Clear Completed returns for Ana (the count 1). The `DELETE` of another User's Todo returns `204`, which gives the other User no signal. This is stated, but the Rule 11 summary says "acts like a Todo that doesn't exist" for `PATCH`. For `PATCH` with a stale `version` on another User's Todo, it is unstated whether `not_found` comes before `version_conflict`. The repository today checks existence by key, so the owner mismatch gives `not_found`. This is probably fine but isn't written.
- **Why it matters:** Minor drift between builders.

### F8 - Major - Sign out on a signed-out or expired User, and the revoke target

- **Where:** Rule 9.
- **Problem:** "Sign out never stops on an error." The spec doesn't say what happens if the stored refresh token is missing, or if the `/logout` URL can't be built. It doesn't say if Sign out is shown during a renewal.
- **Why it matters:** The builder guesses. The exception behavior is unobservable at the seam.

### F9 - Major - Rule 19 doesn't pin the function's contract beyond the header

- **Where:** Rule 19.
- **Problem:** The Then is empty and needs predicting. The spec says the function "adds `X-Robots-Tag: noindex` to every response". It doesn't say whether the existing headers are kept or whether a response that already has the header is changed. It doesn't say the output shape (returns the response object).
- **Why it matters:** Two builders write different vitest assertions.

### F10 - Major - A statement about the code that doesn't match today's tests seam

- **Where:** Testing seam 2 and Rule 11 ("`delete-todo.ts` today" and "`set-todo-completed.ts` today").
- **Problem:** I checked the code. `delete-todo.ts` returns `noContent()` (`204`), and `set-todo-completed.ts` returns `not_found` 404. Both match. The handler tests today `vi.mock` the repository. Rule 11's check, "the owner ID that the Repository gets", does not show that the Repository itself filters by `owner_id`. Nothing at a seam tests the repository's filter, and `api/tests/database/` is not named for rule 11.
- **Why it matters:** The isolation guarantee (another User's Todo "doesn't change") is not observable at any named seam. A builder could ship a handler that passes the right owner while the repository ignores it.
