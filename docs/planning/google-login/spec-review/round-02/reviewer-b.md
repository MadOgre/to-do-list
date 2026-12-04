# Spec review: reviewer b

## Paraphrase

I would build Google-only sign-in with Cognito and oidc-client-ts.

- A `/sign-in` page has a "Continue with Google" button. The button sends the browser to Cognito's `/oauth2/authorize` with PKCE.
- `/auth/callback` exchanges the code. On success the person lands on `/`. On any failure the person lands on `/sign-in` with "Could not sign you in. Try again."
- `/` requires a stored User. `/privacy` and the unknown-address page do not.
- The access token goes into an `Authorization` header on every API call. A `401` or a failed renewal deletes the User and shows `/sign-in` with "Your session ended. Sign in again."
- The header gets an avatar and a "Sign out" button. "Sign out" clears the query cache, revokes the refresh token, deletes the User, and goes to Cognito `/logout`.
- API Gateway's JWT authorizer checks tokens in AWS. The dev server decodes the token and checks `exp`. `DEV_AUTH=e2e` makes every request `e2e-user`.
- Route Handlers take `owner_id` from `sub`.
- `SEED_OWNER_ID` is required for the seed commands.
- Staging loses its password and gets a viewer-response function that adds `x-robots-tag: noindex`.
- Both distributions get a WAF rate rule and the Free plan.
- An SES forwarder sends mail for `admin@` to Gmail.

## Predictions

| Rule | Scenario | Predicted Then |
| --- | --- | --- |
| 1 | Signed out, opens `/` | Address becomes `/sign-in`. The Sign-in Page shows with no error text. No request goes to `/api/todos`. |
| 1 | Unknown address | The NotFound page shows at `/nothing-here`. No redirect. |
| 2 | The click | The browser navigates to `<cognito domain>/oauth2/authorize?identity_provider=Google&response_type=code&code_challenge=...&code_challenge_method=S256&redirect_uri=http://localhost:9000/auth/callback...`. The spec doesn't say whether a discovery request comes first (see F2). |
| 2 | The return | A token request goes to `/oauth2/token`. A User is stored. The address is `/` with no `code` or `state`. The to-do screen shows. |
| 3 | Signed in, opens `/sign-in` | Redirect to `/`. |
| 4 | Canceled at Google | `/sign-in` with "Could not sign you in. Try again." No User stored. |
| 4 | Token request fails | The same. |
| 4 | Wrong state | The same, and no token request is sent. |
| 4 | Another click | A new sign-in starts as in rule 2. The spec doesn't say whether the error text disappears. |
| 5 | Reload | The to-do screen shows. No request to Cognito. |
| 5 | New tab | The same. |
| 7 | Refresh token expired | The User is deleted. The address is `/sign-in`, with "Your session ended. Sign in again." |
| 7 | Cognito unreachable | The same. |
| 8 | A name | Letter `A`. Accessible name "Signed in as Ana Lima". Tooltip "Ana Lima · ana@example.com". |
| 8 | A lowercase name | Letter `B`. Accessible name "Signed in as bob stone". Tooltip "bob stone · bob@example.com". |
| 8 | No name | Letter `C`. Accessible name "Signed in as cara@example.com". Tooltip "cara@example.com". |
| 9 | Sign out | Cache cleared. A `POST` to `/oauth2/revoke`. The User is deleted. The browser goes to `/logout?client_id=...&logout_uri=.../sign-in`. The Sign-in Page shows with no error text. |
| 9 | Revoke fails | The same steps still run. |
| 9 | After signing out | `/` redirects to `/sign-in`. |
| 11 | List | Only Ana's Todos. |
| 11 | Create | The Todo is stored with Ana's `sub` as `owner_id`. The success response is as today. |
| 11 | Complete another User's Todo | `404`, outcome `not_found`. Bob's Todo is unchanged. |
| 11 | Delete another User's Todo | `204`. Bob's Todo is unchanged. |
| 11 | Clear Completed | Only Ana's completed Todo is deleted. Bob's stays. |
| 12 | First sign-in | An empty list. |
| 13 | Loading the list | The User is deleted. The address is `/sign-in`, with "Your session ended. Sign in again." No pop-up. |
| 13 | A change | The same. No pop-up. |
| 14/15 | Signed out | The policy shows. The footer link reads "Back to sign in" and goes to `/sign-in`. |
| 14/15 | Signed in | The policy shows. The link reads "Back to todos" and goes to `/`. |
| 14/15 | The footer link | The browser goes to `/privacy`. |
| 14/15 | Back, signed out | Goes to `/sign-in`. |
| 14/15 | Back, signed in | Goes to `/`. |
| 16 | A valid token | The handler runs with `sub` `7c1e9a52-...` as the Owner. |
| 16 | No header | `401` with `{"message":"Unauthorized"}`. The handler doesn't run. |
| 16 | Expired | The same `401`. |
| 16 | Not a token | The same `401`. |
| 17 | With a token | The handler runs as `e2e-user`. |
| 17 | No token | The handler runs as `e2e-user`. |
| 17 | Unknown value | The dev server stops at start. The error names `DEV_AUTH` and `e2e`. The exact text isn't given. |
| 18 | Reset with the setting | Demo Todos are written under `7c1e9a52-...`. |
| 18 | Reset without the setting | Stops with "SEED_OWNER_ID must be set in the root .env (see .env.example)". No table changes. |
| 18 | Empty value | The same. |
| 18 | Seed Staging without the setting | The same. It stops before the warning. |
| 18 | Keeps other Users' Todos | The 2 `demo-owner` Todos and the 4 `7c1e9a52-...` Todos are deleted. The 3 `sub-bob` Todos stay. The Demo Todos are written under `7c1e9a52-...`. |
| 19 | The function | The response keeps status `200` and `content-type: text/html`, and gains `x-robots-tag: noindex`. |

## Findings

### F1 - Major - Signed-in state with an expired access token is undefined

- **Where:** Rules 3, 5, 7, 14/15.
- **Problem:** Rules 3 and 5 say "signed in" only for a stored User whose access token is still valid. The spec doesn't cover a stored User whose access token has expired but whose refresh token is still valid. Examples: a reload after 2 hours, or a new tab. It doesn't say whether the app renews silently first, or whether it shows the Sign-in Page. Rule 7 only covers a failed renewal. It doesn't say what `/sign-in` and `/privacy` show while a renewal is in flight or after it succeeds.
- **Why it matters:** One builder renews before rendering. Another redirects to `/sign-in`. Both are defensible readings of the rules, and they differ in what the person sees.

### F2 - Major - Source of the OIDC endpoints, and "no request to Cognito"

- **Where:** Rule 2, Rule 5, Implementation Decisions (Vite variables).
- **Problem:** oidc-client-ts normally fetches a discovery document before the authorize redirect and before a renewal. Rule 2 says the click goes "straight" to `/oauth2/authorize`. Rule 5 says "no request goes to Cognito" on a reload. Cognito's discovery document lives on the cognito-idp issuer host, not on the custom domain. The spec lists only `VITE_COGNITO_DOMAIN` and the client ID "plus any other value". It doesn't say whether the endpoints are set statically or discovered. It doesn't say whether the e2e test must also catch the discovery request.
- **Why it matters:** Builders will ship different request sequences. The Rule 5 and Rule 2 tests will pass or fail depending on that choice.

### F3 - Major - `/auth/callback` edge cases

- **Where:** Rule 4, Rule 2.
- **Problem:** "Every failure at `/auth/callback`" is not defined for these cases:
  - the page opened with no `code`, `error` or `state`, such as a bookmark or a reload after a successful callback
  - a callback while the person is already signed in
  - a `code` with no stored state in the browser, such as a new tab
  - an `error` other than `access_denied`
  - the same callback loading twice
- **Why it matters:** Builders will choose different redirects and different error texts for these cases.

### F4 - Major - Lifetime and clearing of the Sign-in Page message

- **Where:** Rules 4, 7, 9, 13.
- **Problem:** The spec doesn't say these things:
  - whether the "Your session ended" or "Could not sign you in" text survives a reload of `/sign-in`
  - whether it clears when the person clicks the button (the "Another click" scenario has no Then)
  - which text wins if both would apply
  - what happens when a session ends while the person is on `/privacy`. Rules 7 and 13 say "the address becomes `/sign-in`", but `/privacy` needs no sign-in.
- **Why it matters:** Each of these is visible behavior that builders decide differently.

### F5 - Major - Which token supplies the name and email for the avatar

- **Where:** Rule 8, Rule 4, e2e stored User.
- **Problem:** Rule 8 says "the token has no name". The API uses the access token, and Cognito access tokens carry no `name` or `email`. Those come from the ID token or the profile. The e2e fixture stores "a fixed string as the token". The spec doesn't say what the stored User must hold for a rule 8 test (profile fields, ID token), or what the avatar shows while the profile is missing. It doesn't say what the avatar shows when the name is only whitespace, or when the first character isn't a letter.
- **Why it matters:** The e2e fixture shape and the avatar fallback are guesses.

### F6 - Major - Forwarder verdict and message handling rules are underspecified

- **Where:** Rules 21 to 24, Implementation Decisions (forwarder).
- **Problem:** The rules have no scenarios. These points are open:
  - "A failed spam or virus verdict" doesn't say whether it means only `FAIL`, or also `GRAY` and `PROCESSING_FAILED`, or a missing verdict.
  - "Keeps the subject and the body as they are" doesn't say what happens to attachments, to HTML and multipart bodies, to messages too large to resend, or to several recipients.
  - It doesn't say what the function does when the S3 read or the send fails.
  - It doesn't say whether the function drops a message to `admin@` that is itself from `admin@`, to avoid a loop.
- **Why it matters:** Two builders ship different filtering and error behavior. The vitest tests with sample SES events can't be written without values.

### F7 - Major - Dev server `Authorization` parsing and the order of checks

- **Where:** Rule 16.
- **Problem:** These cases have no rule:
  - a header with no `Bearer ` prefix, or a different scheme, or different casing
  - an unknown route or method, where `404` and `401` conflict
  - `exp` as a non-number
  - a token with three parts whose payload isn't JSON
  - whether a dev-server `401` is logged, given Invariant 8
- **Why it matters:** Builders will differ on status codes and on what counts as "a value that isn't a JWT".

### F8 - Major - Exact error text for `DEV_AUTH` and for seed edge values

- **Where:** Rule 17, Rule 18.
- **Problem:** Rule 17's Then for an unknown value says only that the error "names the setting and its one allowed value". The exact text isn't given, while Rule 18 gives an exact text. A test needs a literal value (see Testing Decisions). Rule 18 doesn't say how a whitespace-only `SEED_OWNER_ID`, or a value equal to `demo-owner`, behaves.
- **Why it matters:** Builders will write different error texts, and the tests can't check literals.

### F9 - Major - Rule 19 Then isn't fully specified

- **Where:** Rule 19.
- **Problem:** The rule has no stated behavior beyond the Verified-another-way text. The text does not say that the function must keep other headers and the status unchanged. It doesn't say what it does when the response already has `x-robots-tag`. "Every response" also includes error responses.
- **Why it matters:** The function's unit test has no literal expected output.

### F10 - Major - Sign-out when the refresh token is missing, and the logout return

- **Where:** Rule 9.
- **Problem:** The spec doesn't say what "Sign out" does if the stored User has no refresh token, or if the User is already deleted in another tab. "Sign out never stops on an error" doesn't cover a failure of the browser navigation itself. The e2e test (`page.route` on the fake Cognito domain) needs to know whether the revoke request has a body format (`token`, `client_id`).
- **Why it matters:** Builders will implement the revoke request body and the empty-token case differently.
