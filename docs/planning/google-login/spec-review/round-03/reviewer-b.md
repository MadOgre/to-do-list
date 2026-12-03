# Spec review: reviewer b

## Paraphrase

I would build a Cognito-backed Google sign-in. Terraform creates a user pool, app client and custom domain per Environment, with Google as the only identity provider. API Gateway's JWT authorizer guards the five todos Routes. Each Route Handler takes the Owner from the token's `sub`, through a tool function, and `DEMO_OWNER_ID` goes.

The React app gets these changes:
- `/sign-in`, `/auth/callback` and `/privacy` need no sign-in. `/` needs one. A signed-out person on `/` goes to `/sign-in`. An unknown address shows the existing not-found page.
- The "Continue with Google" button goes straight to Cognito's `/oauth2/authorize` with PKCE. The callback checks `state`, exchanges the code, and lands on `/` with a clean address.
- A failed callback ends on `/sign-in` with the error text "Could not sign you in. Try again.".
- The stored User lives in `localStorage`. A reload keeps it. The library renews the token. A failed renewal, or a `401`, deletes the User and shows "Your session ended. Sign in again.".
- The avatar and "Sign out" sit in the header. "Sign out" clears the query cache, revokes the token, deletes the User and goes to Cognito's `/logout`.
- `/privacy` shows the policy, with a footer link that depends on the sign-in state.

The Express dev server decodes the JWT without a signature check and gives `sub` to the event. `DEV_AUTH=e2e` makes every request `e2e-user`.

`SEED_OWNER_ID` becomes required for `db:reset` and `seed:staging`. `seed:staging` deletes only two owners' Todos.

Infra changes:
- Staging loses its password. A viewer response function adds `x-robots-tag: noindex`.
- Each distribution gets a WAF rate rule on the CloudFront Free plan.
- An SES forwarder for `admin@` is added, with a Lambda, an S3 bucket and a lifecycle rule, in `infra/account/`.
- The deploy roles get the new permissions.

## Predictions

| Rule | Scenario | Predicted Then |
| --- | --- | --- |
| 1 | Signed out, opens the to-do screen | The address becomes `/sign-in`, with no request to `/api/todos` and no error text. |
| 1 | Signed out, unknown address | The not-found page shows at `/nothing-here`. There is no redirect. |
| 2 | The click | The browser goes to `<cognito domain>/oauth2/authorize?identity_provider=Google&response_type=code&code_challenge=...&code_challenge_method=S256&redirect_uri=http://localhost:9000/auth/callback`, plus the client ID, scope and state. The spec doesn't say whether the click also needs `state`, `scope` and `client_id`, but I assume yes. |
| 2 | The return | The token request is sent. A User is stored. The browser lands on `/` with no `code` or `state` in the address. The to-do screen shows. |
| 3 | Signed in, opens the Sign-in Page | The address becomes `/`, and the to-do screen shows. |
| 4 | Canceled at Google | The address is `/sign-in`. "Could not sign you in. Try again." shows above the button. No User is stored. |
| 4 | The token request fails | Same as "Canceled at Google". |
| 4 | A wrong `state` | Same as "Canceled at Google". No token request is sent. |
| 4 | Another click | A new authorize trip starts, as in rule 2. The spec doesn't say whether the error text goes away before the redirect. It doesn't matter, because the page is left. |
| 5 | Reload | The to-do screen shows at `/`. No request goes to Cognito. |
| 5 | New tab | Same as "Reload". |
| 5 | Reload after the access token expired | A `POST` to `/oauth2/token` with `grant_type=refresh_token` is sent. The new User is stored. The to-do screen shows. The Sign-in Page never shows. |
| 7 | The refresh token expired | The stored User is deleted. The address is `/sign-in`, with "Your session ended. Sign in again.". |
| 7 | On the Privacy Policy Page | The person stays on `/privacy`. The User is deleted. The footer link reads "Back to sign in". No text shows. |
| 7 | Cognito can't be reached | Same as "The refresh token expired". |
| 8 | A name | The letter is "A". The accessible name is "Signed in as Ana Lima". The tooltip is "Ana Lima · ana@example.com". |
| 8 | A lowercase name | The letter is "B". The accessible name is "Signed in as bob stone". The tooltip is "bob stone · bob@example.com". |
| 8 | No name | The letter is "C". The accessible name is "Signed in as cara@example.com". The tooltip is "cara@example.com". |
| 9 | Sign out | The cache is cleared. A `POST` with the refresh token goes to `/oauth2/revoke`. The stored User is deleted. The browser goes to `/logout?client_id=...&logout_uri=<origin>/sign-in`. The Sign-in Page shows with no text. |
| 9 | The revoke request fails | The same, with no stop. |
| 9 | After signing out | `/` goes to `/sign-in`, with no error text. |
| 11 | List | Only Ana's Todos. The handler passes Ana's `sub` to the Repository. |
| 11 | Create | The Todo is created with `owner_id` = Ana's `sub`. |
| 11 | Complete another User's Todo | `404` with the outcome `not_found`. Bob's Todo doesn't change. |
| 11 | Delete another User's Todo | `204`. Bob's Todo stays. |
| 11 | Clear Completed | Only Ana's completed Todo is deleted. The count is 1. Bob's stays. |
| 12 | First sign-in | The existing empty text shows. |
| 13 | Loading the list | The User is deleted. The address is `/sign-in`, with "Your session ended. Sign in again.". |
| 13 | A change | The same, with no pop-up message. |
| 14/15 | Signed out | The Privacy Policy Page shows. The footer link reads "Back to sign in" and goes to `/sign-in`. |
| 14/15 | Signed in | The page shows. The link reads "Back to todos" and goes to `/`. |
| 14/15 | The footer link | The address is `/privacy`. |
| 14/15 | Back, signed out | The address is `/sign-in`. |
| 14/15 | Back, signed in | The address is `/`. |
| 16 | A valid token | The handler runs with Owner `7c1e9a52-…`. |
| 16 | No header | `401` with `{"message":"Unauthorized"}`. The handler doesn't run. |
| 16 | Expired | Same `401`. |
| 16 | Not a token | Same `401`. |
| 17 | With a token | The handler runs as `e2e-user`. |
| 17 | No token | The handler runs as `e2e-user`. |
| 17 | An unknown value | The dev server stops at start. The error is "DEV_AUTH must be e2e (see .env.example)" or similar. The spec doesn't give the exact message, and the seam 3 test needs a literal. |
| 18 | Reset with the setting | The Demo Todos are written with `owner_id` `7c1e9a52-…`. |
| 18 | Reset without the setting | It stops with "SEED_OWNER_ID must be set in the root .env (see .env.example)". No table changes. |
| 18 | An empty value | Same as "Reset without the setting". |
| 18 | Seed Staging without the setting | The same message. It stops before the warning. |
| 18 | Seed Staging keeps other Users' Todos | The 4 Todos of `SEED_OWNER_ID` and the 2 of `demo-owner` are deleted. The 3 of `sub-bob` stay. The Demo Todos are written under `SEED_OWNER_ID`. |
| 19 | The function | The response has status `200`, `content-type: text/html` and `x-robots-tag: noindex`. |

## Findings

### F1 - Major - Rule 11 can't be observed at its seam

- **Where:** Rule 11 scenarios, against Testing Decisions seam 2.
- **Problem:** Seam 2 is the Route Handler unit tests. The existing tests mock `todos-repository`, and the seam checks "the owner ID that the Repository gets". The Thens "`PATCH` answers `404 not_found`", "`DELETE` answers `204`" and "the other User's Todo doesn't change" depend on the real Repository filtering by owner. A mocked Repository can't show that. "Clear Completed: Ana and Bob each have one completed Todo" needs real storage too. The spec says the browser seam can't show two Users. No seam covers the cross-User isolation.
- **Why it matters:** One builder writes only owner-ID pass-through tests. Another adds Repository tests against DynamoDB Local (`api/tests/database/`). The isolation could go untested. The spec also doesn't say whether the Repository's behavior for an unknown Owner (404 or 204) is new code or kept.

### F2 - Major - A signed-in person on `/auth/callback` or `/sign-in` in unusual states

- **Where:** Rule 3, Rule 4, Rule 5.
- **Problem:** Rule 3 covers a signed-in person with a valid access token. These cases are open:
  - The person is signed in with an expired access token and a valid refresh token, and opens `/sign-in`.
  - The person is signed in, and `/auth/callback` has a stored state in progress (for example, a second tab finishes a sign-in).
  - The callback has an `error` or a bad `state` while a User is stored. Rule 4 says "for a signed-out person".
- **Why it matters:** Builders could renew first, then redirect, or show the Sign-in Page. They could also show the error text, or redirect to `/` silently.

### F3 - Major - The dev server's token parsing edge cases

- **Where:** Rule 16.
- **Problem:** The `Authorization` scheme is not specified:
  - The case of `Bearer`.
  - A raw JWT with no `Bearer`.
  - A `Bearer ` value that has extra spaces.
  - An `exp` that is not a number.
  - An `exp` equal to now.
  - An empty `sub`.
- **Why it matters:** The "same body as API Gateway" goal depends on these cases. Builders will accept or reject different inputs. Seam 3's test then differs from builder to builder.

### F4 - Major - The forwarder rules have no scenarios and leave behaviors open

- **Where:** Rules 21 to 24, and Implementation Decisions "The email forwarder".
- **Problem:** Seam 6 is a vitest test of the handler. The rules have no Given/Then, so the builder can't know what the handler returns or throws. These cases are open:
  - A `FAIL` verdict: what the handler returns, and whether the sender gets a bounce.
  - A failed send: retry, or throw.
  - Several recipients.
  - A message with attachments, or a `From` with several addresses.
  - A name with non-ASCII characters or quotes in the display name.
  - A `From` with no address.
  - A missing verdict field.
- **Why it matters:** Two builders write different handler contracts and tests. The "keeps the subject and the body as they are" rule doesn't say how MIME parts and other headers (`Message-ID`, `Return-Path`, `DKIM`) are handled.

### F5 - Major - Exact error text for `DEV_AUTH` is missing

- **Where:** Rule 17, "An unknown value".
- **Problem:** The Then is "the error names the setting and its one allowed value". Rule 18 gives a literal text. Rule 17 doesn't, and the existing tests assert on exact `DATABASE` texts. Also open: whether an unset `DEV_AUTH` is normal mode or an error. The text implies normal mode. And what about an empty `DEV_AUTH=`?
- **Why it matters:** The test at seam 3 has no literal to check. Builders pick different texts and different handling of the empty value.

### F6 - Major - The Sign-out sequence and its waiting

- **Where:** Rule 9.
- **Problem:** The order is revoke, delete the User, then `/logout`. The spec doesn't say whether the browser waits for the revoke response, or for how long. It doesn't say what happens when the revoke request hangs, and "never stops on an error" doesn't cover a hang. A person who has no stored refresh token is also not covered.
- **Why it matters:** A builder who doesn't wait can cancel the in-flight revoke with the navigation. A builder who waits can hang the sign-out.

### F7 - Major - Rule 4: failure that comes from a replayed or stale callback

- **Where:** Rule 4, Rule 2.
- **Problem:** The state is "stored" by the library, but the spec doesn't say what happens to it after success or failure. It also doesn't say what a reload of `/auth/callback?code=...&state=...` after a failed attempt does. It shows the error again or the page without text. The rule "Each text shows once" covers only a reload of `/sign-in`.
- **Why it matters:** Builders can show the error again on repeat visits or not.

### F8 - Major - Rule 8 profile edge cases

- **Where:** Rule 8.
- **Problem:** "No name" isn't defined as missing, empty or whitespace. A name that starts with a non-letter, or an emoji, isn't covered ("one uppercase letter"). The case of a missing profile (a stored User from before the claims existed, or the e2e fixture with no `profile`) isn't covered.
- **Why it matters:** Builders show different letters or crash when the profile is incomplete.
