# Spec: Google sign-in

## Scope

**Outcome:** A person opens the to-do list website, signs in with their Google account on the new login page, and then sees and changes only their own Todos. The API refuses every todos request that has no valid sign-in.

**The smallest useful version:**

1. Terraform creates one Cognito user pool, one app client and one domain for Staging, and the same for Production. Google is the only identity provider. Nobody can sign up with an email and a password.
2. The React front end gets a new Page, the Sign-in Page, built from the "Google Login" design canvas (desktop and phone, light and dark). Its "Continue with Google" button starts the Google sign-in through Cognito.
3. A person who isn't signed in and opens the to-do screen goes to the Sign-in Page. After the sign-in, the person comes back to the to-do screen.
4. Each of the five todos Routes (`api/routes.json`) needs a valid Cognito access token. The Route Handlers use the token's `sub` as the `owner_id`, in place of `DEMO_OWNER_ID`. A request with no token or a bad token gets `401`.
5. The to-do screen gets a sign-out control: the artboards "Todos · signed in" and "Todos · signed in · Mobile" (`design/DESIGN.md`).
6. A page reload or a new tab doesn't ask the person to sign in again, until the refresh token expires.
7. Local development and the e2e tests keep working.
8. The developer creates the Google Cloud project and its OAuth client by hand, once, from a numbered checklist.

The same feature also builds these parts, which the grill added to the scope:

- The Privacy Policy Page at `/privacy`, with the short privacy policy.
- The email forwarder for `admin@todos.msemko.com`.
- The removal of the Staging Password, and the `noindex` header on Staging.
- The CloudFront Free flat-rate plan with a WAF rate rule, on both distributions.

**Out of scope:**

1. Sign-up and sign-in with an email and a password.
2. Other identity providers, such as Apple, Microsoft or GitHub.
3. A profile page, or the person's Google photo in the header.
4. Deleting an account, and exporting a person's data, in the React front end. (The privacy policy promises both on request by email.)
5. Sharing a list, or a Todo, between Users.
6. Roles, such as an admin who sees every User's Todos.
7. Multi-factor authentication beyond what Google itself asks for.
8. "Sign out everywhere", which revokes the sessions on every device.
9. A terms page. The "Terms" link goes from the design's footer.
10. "Send as `admin@todos.msemko.com`" from Gmail (see Deferred).

## Behavior

The rules come from `decisions.md`, "Rules and Scenarios". Values that the round files mark "Illustration" are made-up values for the tests. The new texts are "Could not sign you in. Try again." and "Your session ended. Sign in again." Each text shows once: a reload of `/sign-in` shows the Sign-in Page with no text (spec-review round-02, Q1). The e2e User's `sub` is `e2e-user`.

This spec's folder is `docs/planning/google-login/`. The paths `design/DESIGN.md`, `decisions.md`, `privacy-policy.md`, `e2e-without-cognito.md` and `questions-round-NN.md` are in that folder.

### Rule 1: A person who isn't signed in sees the Sign-in Page

Why: The to-do screen needs an Owner. The Sign-in Page's address is `/sign-in`.

Only the to-do screen at `/` needs a sign-in. `/sign-in`, `/auth/callback`, `/privacy` and every unknown address need none. A signed-out person on `/` goes to `/sign-in` before any request to `/api/todos`. The Sign-in Page then shows no error text.

| Scenario | Given | Then |
| --- | --- | --- |
| Signed out, opens the to-do screen | no stored User; the person opens `/` | the address becomes `/sign-in`, and the Sign-in Page shows "Sign in" and "Continue with Google". No request goes to `/api/todos` |
| Signed out, unknown address | no stored User; the person opens `/nothing-here` | the NotFound Page shows, as today. It needs no sign-in |

### Rule 2: "Continue with Google" signs the person in

Why: One click, with no Cognito page in between. The e2e tests catch both trips with `page.route`. The real sign-in is verified another way.

The click sends the browser straight to Cognito's `/oauth2/authorize`. The address carries `identity_provider=Google`, `response_type=code`, a PKCE `code_challenge` with `code_challenge_method=S256`, and the `redirect_uri` of `/auth/callback`. Cognito then sends the browser on to Google. After a successful sign-in, the person always lands on `/`. The address then holds no code and no state.

| Scenario | Given | Then |
| --- | --- | --- |
| The click | the Sign-in Page on `http://localhost:9000/sign-in` | the browser goes to `https://auth.todos-staging.msemko.com/oauth2/authorize`, with `identity_provider=Google`, `response_type=code`, a `code_challenge` with `code_challenge_method=S256`, and `redirect_uri=http://localhost:9000/auth/callback` |
| The return | Cognito sends the browser to `/auth/callback?code=abc123&state=<the stored state>`, and the token request succeeds **(Illustration: the e2e test answers it)** | the address becomes `/`, and the to-do screen shows the User's list. The address no longer holds the code |

### Rule 3: A signed-in person skips the Sign-in Page

Why: Nothing to do there.

A signed-in person who opens `/sign-in` goes to `/`. A stored User whose access token has expired is still signed in while the refresh token is valid. On `/sign-in`, the app renews the access token first, as in rule 5, and then goes to `/`. If the renewal fails, rule 7 applies. A signed-in person who opens `/auth/callback` with no sign-in in progress also goes to `/`, with no error text (spec-review round-02, Q3). If a sign-in is in progress for a signed-in person, for example from a second tab, a success stores the new User and goes to `/`. A failure keeps the stored User and goes to `/`, with no error text (spec-review round-03, Q1).

| Scenario | Given | Then |
| --- | --- | --- |
| Signed in, opens the Sign-in Page | a stored User whose access token is still valid; the person opens `/sign-in` | the address becomes `/`, and the to-do screen shows |

### Rule 4: A failed or canceled sign-in shows an error

Why: The person knows that the sign-in didn't work, and can try again.

For a signed-out person, every failure at `/auth/callback` ends on `/sign-in`. A failure is any visit that doesn't store a new User: an `error` parameter of any value, no `code`, no stored state or a `state` that doesn't match it, or a failed token request. The Sign-in Page then shows "Could not sign you in. Try again." above the button. No User is stored. A `state` that doesn't match the stored state sends no token request. The next click on "Continue with Google" starts a new sign-in, as in rule 2.

| Scenario | Given | Then |
| --- | --- | --- |
| Canceled at Google | Cognito sends the browser to `/auth/callback?error=access_denied&state=<the stored state>` | the address becomes `/sign-in`, and the Sign-in Page shows "Could not sign you in. Try again." above the button. No User is stored |
| The token request fails | `/auth/callback?code=abc123&state=<the stored state>`, and the token request answers `400` with `{"error":"invalid_grant"}` | the same: `/sign-in` with "Could not sign you in. Try again." |
| A wrong `state` | `/auth/callback?code=abc123&state=not-the-stored-one` | the same. No token request is sent |
| Another click | the error text shows, and the person clicks "Continue with Google" | the browser goes to Cognito again, as in rule 2 |

### Rule 5: A reload or a new tab keeps the person signed in

Why: Scope item 6. The refresh token expires after 30 days. Cognito owns that expiry, and rule 7 covers it.

With a stored User whose access token is still valid, a reload or a new tab shows the to-do screen. No request goes to Cognito. If the access token has expired but the refresh token is still valid, the app renews the access token first, and then shows the to-do screen. The Sign-in Page doesn't show (scope item 6).

| Scenario | Given | Then |
| --- | --- | --- |
| Reload | a stored User whose access token expires in 30 minutes; the person reloads `/` | the to-do screen shows the User's list. No request goes to Cognito |
| New tab | the same stored User; the person opens `/` in a new tab | the same |
| Reload after the access token expired | a stored User whose access token expired an hour ago; the person reloads `/`, and the renewal request to `/oauth2/token` succeeds | the to-do screen shows the User's list. The Sign-in Page doesn't show |

### Rule 6: The access token renews before it expires, with nothing on the screen

Why: An hour-long session never breaks. Verified another way.

### Rule 7: A failed renewal shows the Sign-in Page

Why: The stored tokens are useless.

Every failed renewal deletes the stored User: an error answer and a network error alike. The address becomes `/sign-in`, and the Sign-in Page shows "Your session ended. Sign in again." On `/privacy`, the person stays on `/privacy` instead. The footer link changes to "Back to sign in", and no text shows (spec-review round-02, Q2).

| Scenario | Given | Then |
| --- | --- | --- |
| The refresh token expired | a stored User whose access token expired a minute ago; the renewal request to `/oauth2/token` answers `400` with `{"error":"invalid_grant"}` | the stored User is deleted, the address becomes `/sign-in`, and the Sign-in Page shows "Your session ended. Sign in again." |
| On the Privacy Policy Page | the same stored User; the person reads `/privacy` when the renewal fails | the stored User is deleted. The address stays `/privacy`, and the footer link reads "Back to sign in". No text shows |
| Cognito can't be reached | the same, but the renewal request fails with a network error | the same result |

### Rule 8: The avatar shows the signed-in User

Why: The person sees which account is signed in (`design/DESIGN.md`). A Google name can be missing, an email can't.

The name and the email come from the ID token's claims: the stored User's `profile`. Cognito's access token carries neither. The avatar shows one uppercase letter: the first letter of the name. An empty name, or a name of only spaces, counts as no name. A first character that isn't a letter shows as it is, such as `7` or `🙂` (spec-review round-03, Q2). If the token has no name, the letter is the first letter of the email. The accessible name is "Signed in as <the name>", or "Signed in as <the email>" with no name. The tooltip is "<the name> · <the email>", with the name as it is, or only the email with no name.

| Scenario | Given | Then |
| --- | --- | --- |
| A name | name `Ana Lima`, email `ana@example.com` **(Illustration)** | the avatar shows `A`. Its accessible name is "Signed in as Ana Lima", and its tooltip is "Ana Lima · ana@example.com" |
| A lowercase name | name `bob stone`, email `bob@example.com` | the avatar shows `B` (uppercase). The tooltip shows the name as it is: "bob stone · bob@example.com" |
| No name | no name in the token; email `cara@example.com` | the avatar shows `C`, the first letter of the email. Its accessible name is "Signed in as cara@example.com", and its tooltip is "cara@example.com" |

### Rule 9: "Sign out" ends the session

Why: The next person on the computer can't use the session. Cognito's side is verified another way.

"Sign out" never stops on an error. It sends a `POST` with the refresh token to Cognito's `/oauth2/revoke`, and deletes the stored User. Then the browser goes to Cognito's `/logout`, with the client ID and the `logout_uri` of `/sign-in`. A failed revoke request doesn't stop the other steps. "Sign out" waits for the revoke request for at most 5 seconds, then goes on as after a failed revoke (spec-review round-03, Q3). After the return, the Sign-in Page shows with no error text.

| Scenario | Given | Then |
| --- | --- | --- |
| Sign out | a signed-in User on `/`; the person clicks "Sign out" | a `POST` goes to `https://auth.todos-staging.msemko.com/oauth2/revoke` with the refresh token. The stored User is deleted. The browser goes to `/logout` with the client ID and `logout_uri=http://localhost:9000/sign-in`. After the return, the Sign-in Page shows, with no error text |
| The revoke request fails | the same, but the revoke request fails with a network error | the rest happens anyway: the stored User is deleted, and the browser goes to `/logout` and back to the Sign-in Page |
| After signing out | the person opens `/` again | the Sign-in Page shows, as in rule 1 |

"Sign out" also clears the whole TanStack Query cache, before the browser goes to Cognito. Another open tab keeps working until it reloads or its access token expires, for at most 1 hour (see Deferred).

### Rule 10: Every todos request without a valid access token gets `401`

Why: Invariant 1 and the outcome. API Gateway's side is verified another way. Rule 16 covers the dev server.

### Rule 11: A User sees and changes only their own Todos

Why: The outcome.

Another User's Todo acts like a Todo that doesn't exist. `PATCH` answers `404` with the outcome `not_found` (`set-todo-completed.ts` today). `DELETE` answers `204` (`delete-todo.ts` today). The other User's Todo doesn't change.

| Scenario | Given | Then |
| --- | --- | --- |
| List | Ana sends `GET /api/todos` | the response holds only Ana's Todos, not `todo-b1` |
| Create | Ana creates "Call mom" | the new Todo has `owner_id` `sub-ana`. Bob's list doesn't show it |
| Complete another User's Todo | Ana sends `PATCH /api/todos/todo-b1` | `404` with the outcome `not_found`, as for a Todo that doesn't exist. `todo-b1` doesn't change |
| Delete another User's Todo | Ana sends `DELETE /api/todos/todo-b1` | `204`, as for a Todo that doesn't exist today (`api/src/resources/todos/route-handlers/delete-todo.ts`). `todo-b1` still exists in Bob's list |
| Clear Completed | Ana and Bob each have one completed Todo; Ana clears the completed Todos | only Ana's completed Todo is gone |

### Rule 12: A new User starts with an empty list

Why: The Demo Todos never belong to a new User.

A User with no Todos sees the existing empty text.

| Scenario | Given | Then |
| --- | --- | --- |
| First sign-in | a User with no Todos | the to-do screen shows "Nothing to do. Add a todo above." (the existing empty text in `frontend/src/pages/Home/Home.tsx`) |

### Rule 13: A `401` from the API ends the session

Why: The token is no longer valid.

A `401` from any todos request deletes the stored User. The address becomes `/sign-in`, and the Sign-in Page shows "Your session ended. Sign in again." A `401` shows no pop-up message, also for a change.

| Scenario | Given | Then |
| --- | --- | --- |
| Loading the list | a signed-in User; `GET /api/todos` answers `401` | the stored User is deleted, the address becomes `/sign-in`, and the Sign-in Page shows "Your session ended. Sign in again." |
| A change | a signed-in User on `/`; the person creates "Call mom", and `POST /api/todos` answers `401` | the same. No pop-up message shows |

### Rule 14 and 15: The Privacy Policy Page and its links

Why: Google and visitors reach the policy without an account. The developer changed the footer link for a signed-in User to "Back to todos" (questions-round-06.md, Q13).

`/privacy` needs no sign-in. Its footer link reads "Back to sign in" and goes to `/sign-in` for a signed-out person. For a signed-in User, the link reads "Back to todos" and goes to `/`.

| Scenario | Given | Then |
| --- | --- | --- |
| Signed out | no stored User; the person opens `/privacy` | the Privacy Policy Page shows the short policy. The address stays `/privacy` |
| Signed in | a signed-in User opens `/privacy` | the same |
| The footer link | the Sign-in Page; the person clicks "Privacy Policy" in "Read our Privacy Policy." | the address becomes `/privacy` |
| Back, signed out | the Privacy Policy Page, no stored User | the footer link reads "Back to sign in". A click on it goes to `/sign-in` |
| Back, signed in | the Privacy Policy Page, a signed-in User | the footer link reads "Back to todos". A click on it goes to `/`, and the to-do screen shows |

The page's text is the short policy: every section of `privacy-policy.md` except the sections marked "Option A only". The contact address is `admin@todos.msemko.com`. "What I store" includes the item about the emails to `admin@todos.msemko.com` and their deletion after 30 days.

### Rule 16: The dev server reads the token

Why: The React front end's refresh code runs locally. The `401` body matches API Gateway's.

The dev server answers `401` with the body `{"message":"Unauthorized"}`, and the handler doesn't run, in these cases: no `Authorization` header, a value that isn't a JWT, a token with no `sub` or no `exp`, and an `exp` in the past. Otherwise the handler runs with the token's `sub` as the Owner.

| Scenario | Given | Then |
| --- | --- | --- |
| A valid token | `Authorization: Bearer <a token with sub 7c1e9a52-… and exp 30 minutes from now>` | `200`, with the Todos whose `owner_id` is `7c1e9a52-…` |
| No header | no `Authorization` header | `401` with `{"message":"Unauthorized"}`. The handler doesn't run |
| Expired | a token whose `exp` was 1 minute ago | `401` with `{"message":"Unauthorized"}` |
| Not a token | `Authorization: Bearer abc` | `401` with `{"message":"Unauthorized"}` |

### Rule 17: The e2e setting

Why: The e2e tests stay local. The setting is `DEV_AUTH=e2e` (spec-review round-01, Q2).

With the e2e setting, every request acts as `e2e-user`, with a token or with none. Any other value stops the dev server at start. The error names the setting and its one allowed value, as `DATABASE` does today (`api/dev/dev-database.ts`).

| Scenario | Given | Then |
| --- | --- | --- |
| With a token | `DEV_AUTH=e2e`; `Authorization: Bearer e2e-token` | the request acts as `e2e-user` |
| No token | `DEV_AUTH=e2e`; no `Authorization` header | the request acts as `e2e-user`. The readiness check and the fixture in `e2e/fixtures.ts` work with no token |
| An unknown value | `DEV_AUTH=yes` | the dev server stops at start with an error that names the setting and its one allowed value, as `DATABASE` does today (`api/dev/dev-database.ts`) |

### Rule 18: The Seed's Owner

Why: The developer sees the Demo Todos after a reset. The e2e config sets `SEED_OWNER_ID: "e2e-user"` (questions-round-06.md, Q1).

If `SEED_OWNER_ID` is missing or empty, `pnpm db:reset` and `pnpm seed:staging` stop with "SEED_OWNER_ID must be set in the root .env (see .env.example)". Each command stops before it changes a table. `pnpm seed:staging` stops before its warning and its yes.

| Scenario | Given | Then |
| --- | --- | --- |
| Reset with the setting | `SEED_OWNER_ID=7c1e9a52-…` in the root `.env`; `pnpm db:reset` | the local table holds the six Demo Todos, each with `owner_id` `7c1e9a52-…` |
| Reset without the setting | no `SEED_OWNER_ID`; `pnpm db:reset` | the command stops with "SEED_OWNER_ID must be set in the root .env (see .env.example)". It stops before it deletes the table, so the table doesn't change |
| An empty value | `SEED_OWNER_ID=` | the same as without the setting |
| Seed Staging without the setting | no `SEED_OWNER_ID`; `pnpm seed:staging` | the same message, before the warning and the yes. Staging's table doesn't change |
| Seed Staging keeps other Users' Todos | Staging holds 3 Todos of `sub-bob`, 2 of `"demo-owner"` and 4 of `SEED_OWNER_ID=7c1e9a52-…`; `pnpm seed:staging`, and the developer answers yes | the 2 Demo Owner's Todos and the 4 old Todos of `7c1e9a52-…` are gone. The six Demo Todos are written under `7c1e9a52-…`. Bob's 3 Todos stay |

The warning of `pnpm seed:staging` names the two owner IDs that it deletes.

### Rule 19: Staging's `noindex` header and no password

Why: The sign-in protects Staging, and search engines stay out. The deployed headers are verified another way.

Staging's viewer response function adds `x-robots-tag: noindex` to every response with a status below 400, with any content type. CloudFront doesn't run viewer response functions when the origin returns a status of 400 or higher, so error responses have no such header. Search engines don't index error responses. The function changes nothing else in the response.

| Scenario | Given | Then |
| --- | --- | --- |
| The function | Staging's viewer response function gets a response with status `200` and the header `content-type: text/html` | the response keeps its status and its headers, and gets `x-robots-tag: noindex` |

### Rule 20: WAF blocks a flooding IP address

Why: A flood from one address costs nothing. Verified another way.

WAF blocks an IP address that sends more than 300 requests in 5 minutes, counted over every request to the distribution. WAF answers `403 Forbidden` until the address's count falls below the limit. Both distributions have the same rule.

### Rule 21 to 24: The email forwarder

Why: The privacy policy's address works. A message to `admin@todos.msemko.com` arrives in the developer's Gmail, from `"<sender's name> via TODO" <admin@todos.msemko.com>`, with the original sender as Reply-To. A `FAIL` in the spam or the virus verdict stops the forwarding. `GRAY` and `PROCESSING_FAILED` don't stop it (spec-review round-02, Q4). Mail to any other address at `todos.msemko.com` is refused. The bucket deletes each message after 30 days. Verified another way, plus vitest tests of the function with sample SES events.

The function keeps the subject and the body as they are. A message with a failed verdict stays in the S3 bucket until the lifecycle rule deletes it.

### Verified another way

Each check runs after a deploy to Staging, or locally where it says so (questions-round-06.md, Q18).

- **Rule 2, the real sign-in:** sign in with Google on Staging and locally. The to-do screen shows the developer's list. Verified by a manual check, because Google blocks automated browsers.
- **Rule 6, the renewal:** leave the to-do screen open for 65 minutes, then create a Todo. The Todo saves with no sign-in. Verified by a manual check, because the e2e tests use a fake token.
- **Rule 9, Cognito's side of "Sign out":** after "Sign out", click "Continue with Google". Google asks which account to use, because Cognito's session ended. Verified by a manual check on Staging.
- **Rule 10, API Gateway's `401`:** `curl -i https://todos-staging.msemko.com/api/todos` with no token answers `401`. Verified by a manual check, because API Gateway runs only in AWS.
- **Rule 19, the headers:** `curl -I https://todos-staging.msemko.com/` shows `x-robots-tag: noindex` and no password prompt. The same command on `https://todos.msemko.com/` shows no `x-robots-tag`. Verified by a manual check after the deploy.
- **Rule 20, the WAF limit:** in the AWS console, the web ACL shows the rate rule with the limit 300 and the window of 5 minutes. The plan shows "Free" on both distributions. Verified by a manual check, because a test flood would cost money and lock out the developer's address.
- **Rules 21 to 24, the email forwarder:** a message from another address to `admin@todos.msemko.com` arrives in Gmail, from `"<name> via TODO"`, and "Reply" answers the sender. A message to `test@todos.msemko.com` bounces. The bucket shows the 30-day lifecycle rule. Verified by a manual check, because SES receives mail only in AWS.

### Guarantees

- **Lambda never runs a todos request without a `sub`.** Ensured by: API Gateway's JWT authorizer on every todos route, and locally the dev server's `401` (rule 16) or `e2e-user` (rule 17). If broken: trusted, no handling. (questions-round-06.md, Q19)

## Invariants

1. The five todos Routes keep their methods, paths, request bodies and success responses (`api/routes.json`, `common/src/todos.ts`). The only new response is `401` for a missing or bad token.
2. A change that names an older Version still fails with `version_conflict` (`setTodoCompleted` in `api/src/resources/todos/todos-repository.ts`).
3. A failed change still shows its pop-up message, except for a `401` (rule 13), from the `MutationCache` in `frontend/src/query-client.ts`, with the texts in `frontend/src/api/error-text.ts`.
4. The Home Page keeps its layout, filters, footer and theme toggle (`frontend/src/pages/Home/Home.tsx`, `frontend/src/components/`). The header's avatar and "Sign out" button from the design are the only additions.
5. The theme toggle keeps its behavior and its stored choice (`frontend/src/components/ThemeToggle/`). The Sign-in Page uses the same theme.
6. Random visitors still can't use Staging. Only the Google accounts on the Staging Google project's test list can sign in. The Staging Password goes.
7. Production stays open to everyone (`infra/envs/prod/main.tf`). Anyone with a Google account can sign in.
8. Every request that reaches Lambda still logs one line with its Outcome (`api/src/router/router.ts`, `docs/logging.md`). A request that API Gateway refuses for a missing, expired or forged token never reaches Lambda. API Gateway's access log records it with its `correlation_id` and status `401` (`aws_apigatewayv2_stage.default` in `infra/modules/app/main.tf`).
9. Log retention stays at 14 days, and the throttling stays at rate 10 and burst 20 (`infra/modules/app/main.tf`).
10. The e2e tests run only against DynamoDB Local (`e2e/playwright.config.ts`, `DATABASE: "local"`).
11. The monthly cost budget of 10 USD and its alerts stay (`infra/account/`).
12. The Production table keeps its deletion protection and point-in-time recovery (`infra/envs/prod/main.tf`).

Constraints that the code doesn't show:

- **Cost (ADR 0016):** the web ACLs exist only with the Free flat-rate plan. A web ACL without the plan costs about 6 USD a month for each distribution, above the 10 USD monthly limit for two.
- **Free plan limits (ADR 0016):** the distributions use no custom cache policy, no custom origin request policy, no custom response headers policy and no KeyValueStore.
- **Owner safety (ADR 0015):** a replaced user pool gives every User a new `sub`, and their Todos lose their Owner. Production's user pool has deletion protection on. A change that forces Terraform to replace a user pool needs a migration plan first.
- **No e2e code in shipped code (ADR 0014):** only `api/dev/` reads the e2e setting. The Lambda code in `api/src/` and the React front end have no e2e branch.
- **Secrets:** the Google client secret and the forwarding address never reach git.

## Implementation Decisions

**The token check (ADR 0014).**

- In AWS, API Gateway's JWT authorizer checks the access token on every route that `aws_apigatewayv2_route.api` generates from `api/routes.json`. It uses the user pool's issuer URL and the app client's client ID. A missing, expired or forged token gets `401` from API Gateway, and Lambda never runs. Reason: configuration with no code, and bad requests never start Lambda.
- Lambda reads `sub` from `event.requestContext.authorizer.jwt.claims`. A tool function in `api/src/route-handler-tools/`, like `readJsonBody`, gives each Route Handler its Owner. `DEMO_OWNER_ID` goes.
- Locally, the Express dev server plays API Gateway's part. It reads `sub` from the token's payload, and checks `exp`, with no signature check and no package. It puts the claims into the event that `toEvent` builds. Reason: only programs on the developer's laptop can reach it. Both dev servers listen only on `localhost`.
- The dev server checks the e2e setting, `DEV_AUTH=e2e`, at start, as it checks `DATABASE` in `api/dev/dev-database.ts`. Only `e2e/playwright.config.ts` (next to `DATABASE: "local"`) and the `pnpm dev:offline` script set it. With the setting, the dev server ignores the token and uses `e2e-user` for every request.

**The Owner (ADR 0015).** Each Todo's `owner_id` is the `sub` of the User's Cognito access token. The Todos with `owner_id = "demo-owner"` stay in the Staging and Production tables, unseen.

**The sign-in in the React front end.**

- `oidc-client-ts` (version 3.5.0) runs the sign-in, stores and refreshes the tokens, and signs out. `react-oidc-context` (version 3.3.1) gives `<AuthProvider>` and `useAuth()`. The developer approved both packages. Reason: small, standard OIDC libraries that work with Cognito.
- The stored User lives in `localStorage`. Reason: scope item 6. The project loads no third-party scripts, and React escapes every Todo title.
- The callback address is `/auth/callback`. The Sign-in Page is at `/sign-in`, in `frontend/src/pages/SignIn/`. The Privacy Policy Page is at `/privacy`, and needs no sign-in.
- "Sign out" does all three levels: it deletes the tokens, revokes the refresh token at Cognito, and ends Cognito's session through `/logout`. It clears the whole query cache first. Reason: one person's Todos never show for another person on the same tab.
- The React front end gets Cognito's settings as Vite variables: `VITE_COGNITO_DOMAIN` and `VITE_COGNITO_CLIENT_ID`, plus any other value that the sign-in library needs, such as the issuer URL. Reason: the client ID exists only after `terraform apply`, and the project already uses `import.meta.env`. The two values are not secrets.
- `pnpm deploy:staging` and `pnpm deploy:prod` build the API, run `terraform apply`, then build the React front end with Cognito's settings from the Terraform outputs, then run `bin/upload-frontend.sh`.
- Locally, the gitignored `frontend/.env.local` holds Staging's values. The developer copies them once from `terraform output` in `infra/envs/staging/`, after the first Staging deploy. The committed `frontend/.env` lists the names in a comment, as it does for `VITE_API_BASE_URL`. The e2e config passes its own values in the `webServer` `env` block.

**Local development and the e2e tests.**

- `pnpm dev` uses the real sign-in against Staging's user pool. Production's app client allows the callback URL `https://todos.msemko.com/auth/callback` and the sign-out URL `https://todos.msemko.com/sign-in`. Staging's app client allows `https://todos-staging.msemko.com/auth/callback` and `https://todos-staging.msemko.com/sign-in`, and also `http://localhost:9000/auth/callback` and `http://localhost:9000/sign-in`. Locally, the developer is their own Staging User, with their Staging `sub`. The local Todos stay in DynamoDB Local. Reason: sign-in, refresh and sign-out bugs show up on the laptop.
- Before a test, Playwright stores a signed-in User in `localStorage`, with a fixed string as the token, an expiry far in the future, and a `profile` with the name and the email. The fixture in `e2e/fixtures.ts` and the readiness check keep working with no token. Tests of "Continue with Google" and "Sign out" catch the trips to Cognito with `page.route`. `e2e-without-cognito.md` follows one e2e run step by step.
- The e2e config sets `SEED_OWNER_ID: "e2e-user"`, because CI has no root `.env`.
- **Contributors without Staging access** use `pnpm dev:offline`, a new script in the root `package.json`. The script starts `pnpm dev` with `DEV_AUTH=e2e` and the e2e config's fake Cognito values, set with `cross-env` so the script works on every OS (ruling 04). `docs/local-development.md` gives a console snippet that writes a fake stored User to `localStorage`, as the e2e tests do. The contributor sets `SEED_OWNER_ID=e2e-user` in the root `.env`. "Continue with Google" and "Sign out" don't work in this mode. No code goes into `frontend/src/`. Reason: a contributor can work in the browser without a Google account on the Staging test list (spec-review round-01, Q7).
- `pnpm invoke` puts `SEED_OWNER_ID` from the root `.env` into the event's claims, in `api/dev/invoke.ts`. The JSON files in `api/dev/sample-events/` carry no `sub`. If `SEED_OWNER_ID` is missing or empty, `pnpm invoke` stops with the same message as in rule 18.

**The Seed.** `SEED_OWNER_ID` is required. `pnpm db:reset` and `pnpm seed:staging` write the Demo Todos under `SEED_OWNER_ID`, and never under `"demo-owner"`. `pnpm seed:staging` deletes only the Todos whose `owner_id` is `SEED_OWNER_ID` or `"demo-owner"`. Today's `deleteEveryTodo` in `api/dev/seed-staging.ts` changes to match. `.env.example` explains how to find the Staging `sub` for a new clone.

**Google and Cognito.**

- Staging and Production each get their own Google Cloud project, with its own OAuth client. The Staging project stays in Testing mode. The developer publishes the Production project. Reason: Google's publishing status belongs to a project.
- The developer puts each Google client secret into AWS Systems Manager Parameter Store by hand, once per Environment, as a `SecureString` parameter. Terraform reads it with a data source, and creates the Google identity provider. The client ID, the scopes and the attribute mapping live in the Terraform code. Reason: one manual value per Environment (follows ADR 0004's pattern).
- The Google identity provider maps Google's `email` and `name` into Cognito's `email` and `name` attributes. Reason: the developer can find a person's `sub` by email.
- Each user pool gets a custom domain: `auth.todos.msemko.com` for Production and `auth.todos-staging.msemko.com` for Staging, each with an ACM certificate and a Route 53 record. Reason: the person sees the project's own domain.
- Cognito lives in one new file, such as `infra/modules/app/cognito.tf`. Its custom domain copies `infra/modules/app/domain.tf`.

**Staging access (ADR 0013, which replaces ADR 0004).**

- These go: the password check in `infra/modules/app/cloudfront-site-gate.js` and its tests, the KeyValueStore `aws_cloudfront_key_value_store.password`, the variable `basic_auth_enabled`, the output `password_store_arn`, the password commands in `docs/local-development.md`, and the term **Staging Password** in `GLOSSARY.md`.
- The CloudFront Function stays, for the path rewrites to `index.html`.
- A second CloudFront Function, only on Staging's distribution, runs at viewer response. It adds `X-Robots-Tag: noindex` to every response: the pages, the files and `/api/*`. Reason: the Free plan forbids custom response headers policies, and the existing function runs at viewer request.
- ADRs 0005, 0006 and 0007 keep their text as history. ADR 0004 names its replacement.
- `GLOSSARY.md`'s **Staging** and **Production** entries mention the Staging Password today. They change to match ADR 0013.

**Flood protection (ADR 0016).**

- Each distribution gets a WAF web ACL (`aws_wafv2_web_acl`) with only the per-IP rate rule, and no AWS managed rule sets. Reason: the Core rule set can block Todo titles that contain code.
- Each distribution gets a subscription `aws_pricingplanmanager_subscription` with `plan_tier = "FREE"`.
- The WAF web ACL and the plan live in one new file, such as `infra/modules/app/waf.tf`.
- The first deploy with the plan goes to Staging. Two points stay unproven until the first subscription: the managed cache policies, and two plans that share the apex domain `msemko.com`.
- If AWS refuses the Free plan for a distribution, the builder removes the subscription and the web ACL from the feature, records the refusal's message, and the plan becomes a follow-up feature.

**The email forwarder.**

- An MX record sends mail for `todos.msemko.com` to SES. SES verifies `todos.msemko.com` with DKIM records in Route 53.
- A receipt rule stores each message for `admin@` in an S3 bucket and starts a small Lambda function. The function reads SES's spam and virus verdicts, and stops only on a `FAIL` in either one. It rewrites the sender, and sends the message on through SES. The rewrite: **From** `"<original sender's name> via TODO" <admin@todos.msemko.com>`, **Reply-To** the original sender's address. If the sender's address has no display name, the address takes the name's place: `"ana@example.com via TODO" <admin@todos.msemko.com>`.
- A lifecycle rule deletes each stored message after 30 days.
- The forwarder lives in `infra/account/`, because one account and region have only one active receipt rule set (ADR 0011: applied from the laptop).
- The Gmail address is a new variable, such as `forward_to_email`, in the gitignored `infra/account/terraform.tfvars`, next to `alert_email`. SES stays in its sandbox. The SES email identity for the address stays outside Terraform, and Terraform only grants the function permission to send to the address (ruling 12).

**The deploy roles.** `local.deploy_policy` in `infra/account/main.tf` gets `cognito-idp`, `ssm` (read of the Google secret parameter), `wafv2` and `pricingplanmanager`.

**The first-time setup.** The spec's checklist for the manual steps, in this order:

1. Create the two Google Cloud projects and their OAuth clients.
2. Put the two Google client secrets into Parameter Store.
3. Set `forward_to_email` in `infra/account/terraform.tfvars`.
4. If the address isn't a verified SES email identity yet, verify the address in the SES console, and click the link in AWS's email (ruling 12).
5. Publish the Production Google project.
6. After the first Staging deploy, copy Cognito's values from `terraform output` in `infra/envs/staging/` into `frontend/.env.local`.
7. Set `SEED_OWNER_ID` in the root `.env`.

The builder writes each step's details when the step comes.

**The cleanup.** The feature's closing checklist has two steps: `pnpm db:reset` locally, and `pnpm seed:staging` after the Staging deploy. Both delete the Demo Owner's Todos with no new code. Production keeps its Demo Owner's Todos.

Starting points: verify before trusting.

- `api/src/route-handler-tools/`
- `api/src/resources/todos/todos-repository.ts`
- `api/src/resources/todos/route-handlers/`
- `api/tests/resources/todos/route-handlers/`, `api/tests/fixtures/events.ts`
- `api/dev/server.ts`, `api/dev/dev-database.ts`
- `api/dev/reset-local-db.ts`, `api/dev/seed-staging.ts`, `api/dev/seeds/`
- `api/dev/sample-events/`
- `api/tests/database/`
- `.env.example`
- `package.json` (the deploy scripts), `bin/upload-frontend.sh`
- `frontend/package.json`
- `frontend/src/main.tsx`, `frontend/src/routes.tsx`, `frontend/src/pages/`
- `frontend/src/components/PageLayout/`, `frontend/src/components/ThemeToggle/`
- `frontend/src/api/api-client.ts`, `frontend/src/query-client.ts`, `frontend/src/vite-env.d.ts`
- `e2e/playwright.config.ts`, `e2e/fixtures.ts`, `e2e/tests/`
- `infra/modules/app/main.tf`, `site.tf`, `variables.tf`, `outputs.tf`, `domain.tf`, `cloudfront-site-gate.js`
- `infra/envs/staging/main.tf`, `infra/envs/prod/main.tf`
- `infra/account/main.tf`, `infra/account/terraform.tfvars.example`
- `infra/tests/cloudfront-site-gate.test.ts`
- `GLOSSARY.md`, `docs/adr/0004-staging-password-in-cloudfront-keyvaluestore.md`
- `docs/local-development.md`, `docs/logging.md`, `docs/structure.md`
- `api/CLAUDE.md`, `frontend/CLAUDE.md`, `e2e/CLAUDE.md`, `infra/CLAUDE.md`

## Prior Art

- **The Sign-in Page and the Privacy Policy Page**: `frontend/src/pages/NotFound/`, with `PageLayout`. Don't copy: its text or its link.
- **The callback page and the guard**: the first of their kind. Use `react-oidc-context`'s documented pattern, with no hand-written token exchange.
- **`<AuthProvider>`**: `frontend/src/main.tsx`. Copy: one more provider, with settings from `import.meta.env`.
- **The `Authorization` header**: `frontend/src/api/api-client.ts`. Copy: an interceptor on `apiClient`.
- **The `401` handling**: `frontend/src/query-client.ts`. Copy: the central error place. Don't copy: the pop-up message.
- **The avatar and "Sign out"**: `frontend/src/components/ThemeToggle/`. Copy: its shape. Don't copy: its theme logic.
- **The Owner in the Route Handlers**: `api/src/route-handler-tools/json-body.ts`. Copy: a tool function like `readJsonBody`.
- **The dev server**: `api/dev/server.ts`. Copy: the claims go into the event from `toEvent`. The dev server checks the e2e setting like `DATABASE` in `api/dev/dev-database.ts`.
- **The signed-in e2e User**: `e2e/fixtures.ts`. Copy: the automatic fixture style.
- **The Seed's Owner**: the root `.env`. Copy: `SEED_OWNER_ID` comes from the root `.env`, as `DATABASE` does.
- **Cognito**: the first of its kind, in one new file such as `infra/modules/app/cognito.tf`. Its custom domain copies `infra/modules/app/domain.tf`.
- **The JWT authorizer**: `aws_apigatewayv2_route.api` in `infra/modules/app/main.tf`. Copy: on every route that it generates from `api/routes.json`.
- **The viewer response function**: `aws_cloudfront_function.viewer_request` in `infra/modules/app/site.tf`. Copy: a plain `.js` file and its vitest test. Don't copy: the password check or the KeyValueStore.
- **The WAF web ACL and the plan**: the first of their kind, in one new file such as `infra/modules/app/waf.tf`.
- **The email forwarder**: `aws_lambda_function.api` in `infra/modules/app/main.tf`. Copy: the shape of the function, its role and its log group. Its code is a plain `.mjs` file that `archive_file` zips, with no build step, and a vitest test in `infra/tests/`. Don't copy: the API's esbuild bundle. The Terraform lives in `infra/account/` (ADR 0011).
- **The deploy roles**: `local.deploy_policy` in `infra/account/main.tf`. Copy: add `cognito-idp`, `ssm`, `wafv2` and `pricingplanmanager`.
- **The new ADR**: the existing ADRs in `docs/adr/`. Copy: the ADR format. ADR 0004 gets a line that names its replacement.

## Testing Decisions

The seams, each the highest one that can still observe its rules:

1. **The app in the browser at `http://localhost:9000`** (Playwright, with the dev server in e2e mode). It covers rules 1 to 5, 7 to 9, 12, 13, 14 and 15. This seam shows what a person sees. Each test writes its own stored User, so the rule 8 tests change the name and the email. Tests of the Sign-in Page skip the stored User. The e2e config's fake Cognito settings replace `auth.todos-staging.msemko.com` in the tests of rules 2 and 9.
2. **The Route Handlers, through their unit tests** (`makeEvent` with `sub` in the claims): rule 11. The browser seam can't show two Users, because e2e mode makes every request `e2e-user`. The tests check the owner ID that the Repository gets.
3. **One exported function in `api/dev/` for the dev server's token step.** It takes the `Authorization` header and the e2e setting, and returns the claims or the `401`. In e2e mode, it always returns the claims of `e2e-user`. Rules 16 and 17. The e2e run starts the dev server only in e2e mode, so the browser can't reach normal mode. The setting check copies `devDatabase` and its test. Seam 1 also shows the "No token" case of rule 17.
4. **The Seed commands' functions**, as `api/tests/database/seed-staging.test.ts` tests them today: rule 18.
5. **The viewer response function**, with a vitest test like `infra/tests/cloudfront-site-gate.test.ts`: rule 19.
6. **The forwarder function's handler**, with sample SES events in a vitest test in `infra/tests/`: rules 21 to 24.

The manual checks in "Verified another way" cover rules 2 (the real sign-in), 6, 9 (Cognito's side) and 10. They also cover rules 19 (the deployed headers), 20 and 21 to 24.

How much testing: one run in headless WebKit, as the e2e tests run today. Nothing in `decisions.md` asks for more browsers or devices.

A good test checks external behavior only. It drives a scenario's Given through the seam, and checks its Then as literal values.

Similar existing tests:

- `e2e/tests/` (for example `see-the-list.spec.ts`, `failures.spec.ts`, `not-found.spec.ts`), with `e2e/fixtures.ts`.
- `api/tests/resources/todos/route-handlers/`, with `api/tests/fixtures/events.ts`.
- `api/tests/database/dev-database.test.ts`, `api/tests/database/seed-staging.test.ts`.
- `infra/tests/cloudfront-site-gate.test.ts`.

## Builder's Discretion

- **Token lifetimes:** Cognito's defaults. The access token and the ID token last 1 hour, and the refresh token lasts 30 days.
- **Deletion protection on Production's user pool:** on. Staging's user pool has it off.
- **The user pool's settings:** Google is the only identity provider. Self sign-up with a password is off. Cognito's `email` and `name` attributes come from Google's `email` and `name`.
- **The sign-in library's settings:** the scopes `openid email profile`. The automatic renewal is on. The stored User lives in `localStorage`. After the callback, the library removes the code and the state from the address.
- **The Sign-in Page's text messages:** a red Mantine `Alert` inside the card, above the button, as "Could not load your todos." shows on the Home Page.
- **While the library loads the stored User, or handles the callback:** the page's background and header, with a Mantine `Loader` where the card goes.
- **The avatar and its tooltip:** Mantine's `Avatar` and `Tooltip`, with the sizes in `design/DESIGN.md`.
- **Names of the new AWS resources:** each name starts with `local.prefix` of `infra/modules/app/`, such as `tdl-staging-users`, `tdl-staging-web` and `tdl-staging-site-acl`. The forwarder's resources in `infra/account/` start with `tdl-mail`.
- **The forwarding function:** `nodejs26.x`, `arm64`, 128 MB, a timeout of 10 seconds, and a log group with 14 days of retention.
- **The privacy policy's "Last updated" date:** the date of the commit that adds the page.
- **The first-time setup:** the spec gives a numbered checklist for the manual steps, in order: the two Google Cloud projects and their OAuth clients, the two Google secrets in Parameter Store, the `forward_to_email` value, the SES address verification, the Production Google project's publishing, the copy of Cognito's values into `frontend/.env.local`, and `SEED_OWNER_ID` in the root `.env`.

Everything else, the builder decides alone.

## Deferred

- **"Send as `admin@todos.msemko.com`"**: deferred because it needs SMTP credentials, Gmail's "Send mail as" setup, and SES production access, which AWS reviews by hand and can refuse. Adding it later costs no change to the forwarder: a Terraform SMTP user or credentials, the production access request, and a checklist for Gmail.
- **A listener that signs out other tabs at once**: deferred because "Sign out everywhere" is out of scope. Another tab works for at most 1 hour after a sign-out. Adding it later costs a listener for the browser's `storage` event, and an e2e test with two tabs. No other change.

## Rejected Alternatives

- **Lambda checks the token with `aws-jwt-verify`**: rejected because bad requests start Lambda, and a package serves only one check.
- **A full `aws-jwt-verify` check in the dev server**: rejected because a package gives no protection on `localhost`.
- **AWS Amplify, or no sign-in library**: rejected because Amplify is large with many unused services, and hand-written sign-in code is security-sensitive.
- **`sessionStorage` or memory for the tokens**: rejected because each new tab, or each reload, would redirect through Cognito.
- **Only deleting the tokens on "Sign out"**: rejected because the person could come back without Google's screen while Cognito's session lasts.
- **A runtime `auth-config.json` for Cognito's settings**: rejected because Vite variables need no extra request on each page load.
- **A button bypass, or a third user pool, for local development**: rejected because the bypass has no real sign-in locally. A third pool adds setup for little gain.
- **A test key that signs real tokens, a password test user, or a fake OIDC server for the e2e tests**: rejected because the dev server only reads the token. A password user is out of scope and needs AWS. A fake server is the most work.
- **One published Google project for both Environments**: rejected because any Google account could sign in to Staging.
- **The Seed with `"demo-owner"` as the fallback owner**: rejected because nothing reads `"demo-owner"` after this feature.
- **`pnpm seed:staging` deletes every Todo in Staging**: rejected because Staging holds the Todos of every person on the test list.
- **A `<meta name="robots">` tag or a `robots.txt` for Staging**: rejected in favor of the viewer response function.
- **AWS's "Core rule set" in the web ACL**: rejected because it can block Todo titles that contain code. The Free plan has no WAF request logs.
- **`alert_email` as the forwarding address**: rejected because one name means one thing.
- **A third-party forwarding service, such as ImprovMX**: rejected in favor of the SES forwarder.
- **Changing the throttling**: rejected because no rate that allows real use keeps a month-long flood under 10 USD.

## Open Questions

None.
