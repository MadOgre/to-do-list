# Spec review: reviewer a

## Paraphrase

I would build Google-only sign-in with Cognito (Terraform per Environment), an OIDC front end (`oidc-client-ts`, tokens in `localStorage`), a Sign-in Page at `/sign-in`, a callback at `/auth/callback`, a public `/privacy` page, and a guard on `/` only. The API checks the access token (API Gateway JWT authorizer in AWS, a dev-server token reader locally, `DEV_AUTH=e2e` for e2e). Handlers use the token `sub` as owner. The Seed uses `SEED_OWNER_ID`. Staging loses its password and gets a `noindex` viewer-response function. Both distributions get a WAF rate rule on the Free plan. An SES forwarder for `admin@` goes in `infra/account/`.

## Predictions

| Rule | Scenario | Predicted Then |
| --- | --- | --- |
| 1 | Signed out, opens the to-do screen | Address becomes `/sign-in`; Sign-in Page with no error text; no request to `/api/todos` |
| 1 | Signed out, unknown address | The NotFound page at `/nothing-here`, no redirect (the spec doesn't say what an unknown address shows, only that it needs no sign-in) |
| 2 | The click | Browser goes to `https://<cognito domain>/oauth2/authorize?...identity_provider=Google&response_type=code&code_challenge=...&code_challenge_method=S256&redirect_uri=http://localhost:9000/auth/callback` (client_id, scope, state also present, not listed) |
| 2 | The return | Token request sent, User stored, browser lands on `/` with no code or state in the address, to-do screen shows |
| 3 | Signed in, opens the Sign-in Page | Goes to `/` |
| 4 | Canceled at Google | On `/sign-in`, error "Could not sign you in. Try again." above the button, no User stored |
| 4 | The token request fails | Same as above |
| 4 | A wrong `state` | Same, and no token request sent |
| 4 | Another click | A new sign-in starts as in rule 2; the spec doesn't say whether the error text disappears at once or only on the leave |
| 5 | Reload | To-do screen shows, no request to Cognito |
| 5 | New tab | Same |
| 5 | Reload after expiry | Renewal request, then the to-do screen; no Sign-in Page |
| 7 | The refresh token expired | User deleted; address `/sign-in`; text "Your session ended. Sign in again." |
| 7 | On the Privacy Policy Page | Stays on `/privacy`; footer link "Back to sign in"; no text |
| 7 | Cognito can't be reached | Same as the first row |
| 8 | A name | Letter "A"; accessible name "Signed in as Ana Lima"; tooltip "Ana Lima · ana@example.com" |
| 8 | A lowercase name | Letter "B"; "Signed in as bob stone"; tooltip "bob stone · bob@example.com" |
| 8 | No name | Letter "C"; "Signed in as cara@example.com"; tooltip "cara@example.com" |
| 9 | Sign out | POST to `/oauth2/revoke` with the refresh token, User deleted, cache cleared, browser to `/logout?client_id=...&logout_uri=.../sign-in`, then Sign-in Page with no text |
| 9 | The revoke request fails | Same steps all happen |
| 9 | After signing out | `/` goes to `/sign-in`, no text |
| 11 | List | Only Ana's Todos |
| 11 | Create | Todo stored with `owner_id` = Ana's `sub`; success response as today |
| 11 | Complete another User's Todo | `404`, outcome `not_found`, Todo unchanged |
| 11 | Delete another User's Todo | `204`, Todo unchanged |
| 11 | Clear Completed | Only Ana's completed Todo deleted; Bob's stays (the response count is not stated; I assume 1) |
| 12 | First sign-in | The existing empty text |
| 13 | Loading the list | User deleted; `/sign-in`; "Your session ended. Sign in again." |
| 13 | A change | Same, and no pop-up |
| 14/15 | Signed out | Privacy page shows; footer link "Back to sign in" |
| 14/15 | Signed in | Page shows; link "Back to todos" |
| 14/15 | The footer link | Goes to `/privacy` |
| 14/15 | Back, signed out | Goes to `/sign-in` |
| 14/15 | Back, signed in | Goes to `/` |
| 16 | A valid token | Handler runs with owner `7c1e9a52-...` |
| 16 | No header | `401`, body `{"message":"Unauthorized"}`, no handler |
| 16 | Expired | Same `401` |
| 16 | Not a token | Same `401` |
| 17 | With a token | Owner `e2e-user` |
| 17 | No token | Owner `e2e-user` |
| 17 | An unknown value | Dev server fails at start; message names `DEV_AUTH` and `e2e` |
| 18 | Reset with the setting | Demo Todos written under `7c1e9a52-...` |
| 18 | Reset without the setting | Stops with "SEED_OWNER_ID must be set in the root .env (see .env.example)", no table changed |
| 18 | An empty value | Same |
| 18 | Seed Staging without the setting | Same message, before the warning |
| 18 | Seed Staging keeps other Users' Todos | The 2 `demo-owner` and 4 owner Todos deleted; 3 `sub-bob` stay; Demo Todos written under `7c1e9a52-...` |
| 19 | The function | Same response plus `x-robots-tag: noindex`; nothing else changed |

## Findings

### F1 - Major - Signed-in person with an expired access token on `/sign-in`

- **Where:** Rule 3, Rule 5, Rule 7.
- **Problem:** Rule 3 covers only a stored User whose access token is still valid. Rule 5 covers a reload on `/`. Nobody says what `/sign-in` does for a stored User with an expired access token (a valid refresh token, or an expired one). It could show the page, renew first and redirect to `/`, or redirect and fail.
- **Why it matters:** Two builders ship different redirects. This happens whenever someone opens a `/sign-in` bookmark the next day.

### F2 - Major - Callback failure for a signed-in person

- **Where:** Rule 3 and Rule 4.
- **Problem:** Rule 4 covers "a signed-out person". Rule 3 covers a signed-in person at `/auth/callback` "with no sign-in in progress". A signed-in person who opens `/auth/callback?error=...` or a `code` with a wrong `state` (an old tab, or a second tab finishing a sign-in) falls between them.
- **Why it matters:** One builder shows the error and deletes the User. Another goes to `/` with no text.

### F3 - Major - Lifetime of the error text and the "Another click" scenario

- **Where:** Scope line "Each text shows once"; Rule 4 "Another click"; Rule 7; Rule 13.
- **Problem:** "Shows once" is defined only for the reload of `/sign-in`. The spec says nothing about the text on a click (does it clear at once, or stay until the redirect?), after a visit to `/privacy` and back, or when the person goes to `/sign-in` by an in-app link. It doesn't say where the "once" state lives. The "Another click" scenario has no observable Then, because the browser has left the page.
- **Why it matters:** Builders pick different clearing moments, and the e2e Then can't be written as a literal value.

### F4 - Major - Stored-User and renewal behavior on `/privacy`, `/auth/callback` and the unknown-address page

- **Where:** Rule 7, Rule 1.
- **Problem:** Rule 7 names only `/privacy` as the page where a failed renewal doesn't redirect. A stored User with an expired access token on an unknown address (NotFound) or on `/sign-in` is not covered. Also, a signed-in person on an unknown address: does the NotFound page change?
- **Why it matters:** The redirect rule and the "Your session ended" text differ per page, and builders have to guess.

### F5 - Major - Rule 11 "Clear Completed" Then and the response body

- **Where:** Rule 11 scenarios.
- **Problem:** The Then is empty, and Invariant 1 keeps the success response. The spec doesn't say whether the returned count covers only Ana's Todos. It doesn't say whether the List and Create scenarios need an exact fixture (the Given has no Todos named).
- **Why it matters:** A test can't check literal values. A builder could keep the count of all deleted Todos.

### F6 - Major - `pnpm invoke` and the sample events without `SEED_OWNER_ID`

- **Where:** Implementation Decisions, "Local development".
- **Problem:** Rule 18 defines the failure only for `db:reset` and `seed:staging`. For `pnpm invoke`, the spec doesn't say what happens when `SEED_OWNER_ID` is missing (a stop with a message? an event without `sub` and a handler crash?).
- **Why it matters:** Two builders ship different errors for one command. The handler's behavior with no `sub` is "trusted, no handling", which leaves a crash undefined.

### F7 - Major - Dev server token edge cases

- **Where:** Rule 16.
- **Problem:** The rule lists the missing header, "not a JWT", no `sub`, no `exp` and an expired `exp`. It does not say how it treats a header with no `Bearer ` scheme, a lowercase `bearer`, a payload that is not valid base64 or JSON, or a non-numeric `exp`. "A value that isn't a JWT" does not define what counts as a JWT.
- **Why it matters:** The unit-testable function has undefined results for these inputs, so builders accept different sets.

### F8 - Major - Avatar letter and name edge cases

- **Where:** Rule 8.
- **Problem:** An empty or whitespace-only name, a name that starts with a non-letter or an emoji, and a lowercase non-Latin first letter have no rule. "Missing" for the name is not defined as a missing claim or an empty string. The email's case is also unspecified (the letter is uppercase).
- **Why it matters:** The avatar can show a blank or a wrong letter, and the tooltip can start with " · ".

### F9 - Major - Forwarder: failed verdicts and refusals have no visible result

- **Where:** Rules 21 to 24, Implementation Decisions "The email forwarder".
- **Problem:** "A `FAIL` stops the forwarding" doesn't say whether the sender gets a bounce, or whether the function drops it silently. "Refused" for other addresses doesn't say whether the SES rule set bounces or just has no matching rule. Handling of a sender with no `From` display name is given, but not of a `Reply-To` header that the original already has, or of attachments and multi-recipient mail.
- **Why it matters:** The vitest tests of the handler can't have literal expected outputs for these cases.

### F10 - Major - Rules 6, 10 and 20 to 24 have no Then and no scenario table

- **Where:** Rule 6, Rule 10, Rule 20, Rules 21 to 24.
- **Problem:** The spec marks them "Verified another way", and the manual checks exist. But Rule 6 doesn't say what the renewal does when the tab is in the background or offline, or when the browser's timer is throttled. It also doesn't say how many minutes before expiry the renewal runs (library default is assumed, but not named).
- **Why it matters:** A builder who changes the renewal window changes when the 65-minute check passes.

### F11 - Major - Rule 9 return and the "once" text conflict

- **Where:** Rule 9 and Scope's "Each text shows once".
- **Problem:** The return from Cognito's `/logout` lands on `/sign-in`. The spec says "no error text", but never says what happens if "Sign out" runs after a `401` banner state is pending, or if the logout redirect itself fails (a Cognito error page, or a `logout_uri` not allowed). On a failed revoke, nothing is shown at all.
- **Why it matters:** The failure of the `/logout` redirect is an edge case that really happens and has no rule.
