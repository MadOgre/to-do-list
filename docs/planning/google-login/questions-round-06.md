# Round 6 questions: the examples for each rule

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

Each table gives concrete cases of one rule. The results become the tests later, so each result must be right. Names marked **(Illustration)** are made-up values: the tests can use them as they are.

Values that these questions propose for the first time:

- **The Sign-in Page's address:** `/sign-in`.
- **The sign-in error text:** "Could not sign you in. Try again." It follows the style of "Could not load your todos." (`frontend/src/pages/Home/Home.tsx`).
- **The session-ended text:** "Your session ended. Sign in again."
- **The e2e User's `sub`:** `e2e-user`.
- **The e2e setting:** `DEV_AUTH=e2e` **(Illustration)**. The spec chooses the name.

❓ **Q1** - **The e2e run and the required Seed Owner**: Should the e2e config set `SEED_OWNER_ID` to `e2e-user`?

Round 5 made `SEED_OWNER_ID` required (decisions.md, "The Seed's Owner is required"). The e2e run starts with `pnpm db:reset` (`e2e/playwright.config.ts`, the `webServer` command). CI has no root `.env`, so that reset would fail.

The e2e config already sets `DATABASE: "local"` in the `webServer` `env` block. Each test empties the e2e User's list first (`e2e/fixtures.ts`), so Demo Todos under `e2e-user` change nothing.

**The first local setup.** A new clone needs your Staging `sub` before its first `pnpm db:reset`. You find it on the Users page of Staging's user pool in the Cognito console, after one sign-in on Staging. `.env.example` explains this next to `SEED_OWNER_ID`.

- **A. The e2e config sets `SEED_OWNER_ID: "e2e-user"`, next to `DATABASE: "local"`.**
- **B. The e2e run skips the Seed.** The reset needs a new option to skip the Seed.

➡️ A.

**Answer:**
A

---

❓ **Q2** - **Rule 1: A person who isn't signed in sees the Sign-in Page**: Are these results right?

| Scenario | Given | Then |
| --- | --- | --- |
| Signed out, opens the to-do screen | no stored User; the person opens `/` | the address becomes `/sign-in`, and the Sign-in Page shows "Sign in" and "Continue with Google". No request goes to `/api/todos` |
| Signed out, unknown address | no stored User; the person opens `/nothing-here` | the NotFound Page shows, as today. It needs no sign-in |

➡️ Yes, both results are right.

**Answer:**
As recommended

---

❓ **Q3** - **Rule 2: "Continue with Google" signs the person in**: Are these results right?

| Scenario | Given | Then |
| --- | --- | --- |
| The click | the Sign-in Page on `http://localhost:9000/sign-in` | the browser goes to `https://auth.todos-staging.msemko.com/oauth2/authorize`, with `identity_provider=Google`, `response_type=code`, a `code_challenge` with `code_challenge_method=S256`, and `redirect_uri=http://localhost:9000/auth/callback` |
| The return | Cognito sends the browser to `/auth/callback?code=abc123&state=<the stored state>`, and the token request succeeds **(Illustration: the e2e test answers it)** | the address becomes `/`, and the to-do screen shows the User's list. The address no longer holds the code |

The e2e tests catch both trips with `page.route`, so no request reaches Cognito.

➡️ Yes, both results are right.

**Answer:**
Yes

---

❓ **Q4** - **Rule 3: A signed-in person skips the Sign-in Page**: Is this result right?

| Scenario | Given | Then |
| --- | --- | --- |
| Signed in, opens the Sign-in Page | a stored User whose access token is still valid; the person opens `/sign-in` | the address becomes `/`, and the to-do screen shows |

➡️ Yes.

**Answer:**
Yed

---

❓ **Q5** - **Rule 4: A failed or canceled sign-in shows an error**: Are these results right?

| Scenario | Given | Then |
| --- | --- | --- |
| Canceled at Google | Cognito sends the browser to `/auth/callback?error=access_denied&state=<the stored state>` | the address becomes `/sign-in`, and the Sign-in Page shows "Could not sign you in. Try again." above the button. No User is stored |
| The token request fails | `/auth/callback?code=abc123&state=<the stored state>`, and the token request answers `400` with `{"error":"invalid_grant"}` | the same: `/sign-in` with "Could not sign you in. Try again." |
| A wrong `state` | `/auth/callback?code=abc123&state=not-the-stored-one` | the same. No token request is sent |
| Another click | the error text shows, and the person clicks "Continue with Google" | the browser goes to Cognito again, as in rule 2 |

➡️ Yes, all four results are right.

**Answer:**
Yes

---

❓ **Q6** - **Rule 5: A reload keeps the person signed in**: Are these results right?

| Scenario | Given | Then |
| --- | --- | --- |
| Reload | a stored User whose access token expires in 30 minutes; the person reloads `/` | the to-do screen shows the User's list. No request goes to Cognito |
| New tab | the same stored User; the person opens `/` in a new tab | the same |

The 30-day expiry of the refresh token belongs to Cognito. When the refresh token has expired, the renewal fails, and rule 7 applies.

➡️ Yes, both results are right.

**Answer:**
Yes

---

❓ **Q7** - **Rule 7: A failed renewal shows the Sign-in Page**: Are these results right?

| Scenario | Given | Then |
| --- | --- | --- |
| The refresh token expired | a stored User whose access token expired a minute ago; the renewal request to `/oauth2/token` answers `400` with `{"error":"invalid_grant"}` | the stored User is deleted, the address becomes `/sign-in`, and the Sign-in Page shows "Your session ended. Sign in again." |
| Cognito can't be reached | the same, but the renewal request fails with a network error | the same result |

➡️ Yes, both results are right.

**Answer:**
Yes

---

❓ **Q8** - **Rule 8: The avatar shows the signed-in User**: Are these results right?

| Scenario | Given | Then |
| --- | --- | --- |
| A name | name `Ana Lima`, email `ana@example.com` **(Illustration)** | the avatar shows `A`. Its accessible name is "Signed in as Ana Lima", and its tooltip is "Ana Lima · ana@example.com" |
| A lowercase name | name `bob stone`, email `bob@example.com` | the avatar shows `B` (uppercase). The tooltip shows the name as it is: "bob stone · bob@example.com" |
| No name | no name in the token; email `cara@example.com` | the avatar shows `C`, the first letter of the email. Its accessible name is "Signed in as cara@example.com", and its tooltip is "cara@example.com" |

A Google account always has an email. A name can be missing, for example in some company accounts.

➡️ Yes, all three results are right.

**Answer:**
Yes

---

❓ **Q9** - **Rule 9: "Sign out" ends the session**: Are these results right?

| Scenario | Given | Then |
| --- | --- | --- |
| Sign out | a signed-in User on `/`; the person clicks "Sign out" | a `POST` goes to `https://auth.todos-staging.msemko.com/oauth2/revoke` with the refresh token. The stored User is deleted. The browser goes to `/logout` with the client ID and `logout_uri=http://localhost:9000/sign-in`. After the return, the Sign-in Page shows, with no error text |
| The revoke request fails | the same, but the revoke request fails with a network error | the rest happens anyway: the stored User is deleted, and the browser goes to `/logout` and back to the Sign-in Page |
| After signing out | the person opens `/` again | the Sign-in Page shows, as in rule 1 |

➡️ Yes, all three results are right.

**Answer:**
Yes

---

❓ **Q10** - **Rule 11: A User sees and changes only their own Todos**: Are these results right?

Ana's `sub` is `sub-ana`, and Bob's is `sub-bob` **(Illustration)**. Bob owns the Todo `todo-b1`, "Buy milk".

| Scenario | Given | Then |
| --- | --- | --- |
| List | Ana sends `GET /api/todos` | the response holds only Ana's Todos, not `todo-b1` |
| Create | Ana creates "Call mom" | the new Todo has `owner_id` `sub-ana`. Bob's list doesn't show it |
| Complete another User's Todo | Ana sends `PATCH /api/todos/todo-b1` | `404` with the outcome `not_found`, as for a Todo that doesn't exist. `todo-b1` doesn't change |
| Delete another User's Todo | Ana sends `DELETE /api/todos/todo-b1` | `204`, as for a Todo that doesn't exist today (`api/src/resources/todos/route-handlers/delete-todo.ts`). `todo-b1` still exists in Bob's list |
| Clear Completed | Ana and Bob each have one completed Todo; Ana clears the completed Todos | only Ana's completed Todo is gone |

➡️ Yes, all five results are right.

**Answer:**
Yes

---

❓ **Q11** - **Rule 12: A new User starts with an empty list**: Is this result right?

| Scenario | Given | Then |
| --- | --- | --- |
| First sign-in | a User with no Todos | the to-do screen shows "Nothing to do. Add a todo above." (the existing empty text in `frontend/src/pages/Home/Home.tsx`) |

➡️ Yes.

**Answer:**
Yes

---

❓ **Q12** - **Rule 13: A `401` from the API ends the session**: Are these results right?

| Scenario | Given | Then |
| --- | --- | --- |
| Loading the list | a signed-in User; `GET /api/todos` answers `401` | the stored User is deleted, the address becomes `/sign-in`, and the Sign-in Page shows "Your session ended. Sign in again." |
| A change | a signed-in User on `/`; the person creates "Call mom", and `POST /api/todos` answers `401` | the same. No pop-up message shows |

➡️ Yes, both results are right.

**Answer:**
Yes

---

❓ **Q13** - **Rules 14 and 15: The Privacy Policy Page and its links**: Are these results right?

| Scenario | Given | Then |
| --- | --- | --- |
| Signed out | no stored User; the person opens `/privacy` | the Privacy Policy Page shows the short policy. The address stays `/privacy` |
| Signed in | a signed-in User opens `/privacy` | the same |
| The footer link | the Sign-in Page; the person clicks "Privacy Policy" in "Read our Privacy Policy." | the address becomes `/privacy` |
| Back, signed out | the Privacy Policy Page, no stored User; the person clicks "Back to sign in" | the address becomes `/sign-in` |
| Back, signed in | the Privacy Policy Page, a signed-in User; the person clicks "Back to sign in" | the to-do screen shows, by rule 3 |

➡️ Yes, all five results are right.

**Answer:**
first 4 are right
for signed in user can the link read - back to todos?

---

❓ **Q14** - **Rule 16: The dev server reads the token**: Are these results right?

The dev server runs without the e2e setting. Its `401` body matches API Gateway's: `{"message":"Unauthorized"}`.

| Scenario | Given | Then |
| --- | --- | --- |
| A valid token | `Authorization: Bearer <a token with sub 7c1e9a52-… and exp 30 minutes from now>` | `200`, with the Todos whose `owner_id` is `7c1e9a52-…` |
| No header | no `Authorization` header | `401` with `{"message":"Unauthorized"}`. The handler doesn't run |
| Expired | a token whose `exp` was 1 minute ago | `401` with `{"message":"Unauthorized"}` |
| Not a token | `Authorization: Bearer abc` | `401` with `{"message":"Unauthorized"}` |

➡️ Yes, all four results are right.

**Answer:**
Yes

---

❓ **Q15** - **Rule 17: The e2e setting**: Are these results right?

| Scenario | Given | Then |
| --- | --- | --- |
| With a token | `DEV_AUTH=e2e`; `Authorization: Bearer e2e-token` | the request acts as `e2e-user` |
| No token | `DEV_AUTH=e2e`; no `Authorization` header | the request acts as `e2e-user`. The readiness check and the fixture in `e2e/fixtures.ts` work with no token |
| An unknown value | `DEV_AUTH=yes` | the dev server stops at start with an error that names the setting and its one allowed value, as `DATABASE` does today (`api/dev/dev-database.ts`) |

➡️ Yes, all three results are right.

**Answer:**
Yes

---

❓ **Q16** - **Rule 18: The Seed's Owner**: Are these results right?

| Scenario | Given | Then |
| --- | --- | --- |
| Reset with the setting | `SEED_OWNER_ID=7c1e9a52-…` in the root `.env`; `pnpm db:reset` | the local table holds the six Demo Todos, each with `owner_id` `7c1e9a52-…` |
| Reset without the setting | no `SEED_OWNER_ID`; `pnpm db:reset` | the command stops with "SEED_OWNER_ID must be set in the root .env (see .env.example)". It stops before it deletes the table, so the table doesn't change |
| An empty value | `SEED_OWNER_ID=` | the same as without the setting |
| Seed Staging without the setting | no `SEED_OWNER_ID`; `pnpm seed:staging` | the same message, before the warning and the yes. Staging's table doesn't change |

➡️ Yes, all four results are right.

**Answer:**
Yes

---

❓ **Q17** - **Rule 19: The `noindex` header**: Is this result right?

| Scenario | Given | Then |
| --- | --- | --- |
| The function | Staging's viewer response function gets a response with status `200` and the header `content-type: text/html` | the response keeps its status and its headers, and gets `x-robots-tag: noindex` |

The function's vitest test checks this, as `infra/tests/cloudfront-site-gate.test.ts` checks the existing function. Q18 covers what a test can't prove.

➡️ Yes.

**Answer:**
Yes

---

❓ **Q18** - **Verified another way**: Should these behaviors be checked by hand, because no automated test can prove them?

Each check runs after a deploy to Staging, or locally where it says so.

- **Rule 2, the real sign-in:** sign in with Google on Staging and locally. The to-do screen shows your list. Verified by a manual check, because Google blocks automated browsers.
- **Rule 6, the renewal:** leave the to-do screen open for 65 minutes, then create a Todo. The Todo saves with no sign-in. Verified by a manual check, because the e2e tests use a fake token.
- **Rule 9, Cognito's side of "Sign out":** after "Sign out", click "Continue with Google". Google asks which account to use, because Cognito's session ended. Verified by a manual check on Staging.
- **Rule 10, API Gateway's `401`:** `curl -i https://todos-staging.msemko.com/api/todos` with no token answers `401`. Verified by a manual check, because API Gateway runs only in AWS.
- **Rule 19, the headers:** `curl -I https://todos-staging.msemko.com/` shows `x-robots-tag: noindex` and no password prompt. The same command on `https://todos.msemko.com/` shows no `x-robots-tag`. Verified by a manual check after the deploy.
- **Rule 20, the WAF limit:** WAF counts approximately, and it acts within a minute or two. The check: the web ACL shows the rate rule with the limit 300 and the window of 5 minutes in the AWS console, and the plan shows "Free" on both distributions. Verified by a manual check, because a test flood would cost money and lock out your own address.
- **Rules 21 to 24, the email forwarder:** send a message from another address to `admin@todos.msemko.com`. It arrives in your Gmail, from `"<name> via TODO"`, and "Reply" answers the sender. A message to `test@todos.msemko.com` bounces. The bucket shows the 30-day lifecycle rule. Verified by a manual check, because SES receives mail only in AWS. The forwarding function's message rewrite and its verdict check also get vitest tests with sample SES events.

➡️ Yes, check these by hand.

**Answer:**
Yes

---

❓ **Q19** - **A guarantee**: Is this case trusted with no handling?

**Lambda never runs a todos request without a `sub`.** Ensured by: API Gateway's JWT authorizer on every todos route (round 2, Q1). Locally, the dev server answers `401` before the handler runs (rule 16), or uses `e2e-user` (rule 17).

If it ever breaks, the tool function that reads the Owner gets no `sub`. "Trusted, no handling" means that the code doesn't plan for that case. The DynamoDB request with an empty key then fails, and the request ends with `500`, which the logs record.

➡️ Yes, trusted, no handling.

**Answer:**
Yes

---
