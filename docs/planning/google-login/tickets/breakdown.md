# Ticket breakdown: google-login

The spec has 47 scenarios. The breakdown has 12 tickets. Tickets 01 to 08 hold every scenario except one. Ticket 10 holds the last scenario (rule 19). Tickets 09, 11 and 12 have no scenario tables. Their rules are "Verified another way", plus the vitest tests of the forwarder in ticket 12.

## The tickets

### 01 - The dev server reads the token

- **Blocked by:** None
- **What it delivers:** The dev server's token step: one exported function in `api/dev/` that takes the `Authorization` header and the e2e setting, and returns the claims or the `401`. The dev server puts the claims into the event from `toEvent`. The dev server checks `DEV_AUTH` at start, as `devDatabase` checks `DATABASE`. The e2e config sets `DEV_AUTH: "e2e"`. The Route Handlers still use `DEMO_OWNER_ID`, so the e2e tests stay green.
- **Scenarios:** rule 16: "A valid token", "No header", "Expired", "Not a token". Rule 17: "With a token", "No token", "An unknown value".

### 02 - The Route Handlers use the token's Owner

- **Blocked by:** 01
- **What it delivers:** A tool function in `api/src/route-handler-tools/` gives each Route Handler the Owner from `event.requestContext.authorizer.jwt.claims.sub`. `DEMO_OWNER_ID` goes. `makeEvent` gets a `sub` in the claims. `pnpm invoke` puts `SEED_OWNER_ID` into the event's claims, and stops with rule 18's message when `SEED_OWNER_ID` is missing or empty.
- **Scenarios:** rule 11: "List", "Create", "Complete another User's Todo", "Delete another User's Todo", "Clear Completed".

### 03 - The Seed writes under `SEED_OWNER_ID`

- **Blocked by:** 02
- **What it delivers:** `pnpm db:reset` and `pnpm seed:staging` require `SEED_OWNER_ID`, and write the Demo Todos under it. `pnpm seed:staging` deletes only the Todos of `SEED_OWNER_ID` and `"demo-owner"`, and its warning names both owner IDs. The e2e config sets `SEED_OWNER_ID: "e2e-user"`. `.env.example` explains how to find the Staging `sub`. First-time setup step 7 (`SEED_OWNER_ID` in the root `.env`).
- **Scenarios:** rule 18: "Reset with the setting", "Reset without the setting", "An empty value", "Seed Staging without the setting", "Seed Staging keeps other Users' Todos".

### 04 - The Sign-in Page guards the to-do screen

- **Blocked by:** 03
- **What it delivers:** The two packages, `<AuthProvider>`, the Vite variables for Cognito, the guard on `/`, and the Sign-in Page at `/sign-in` from the design (with its "Continue with Google" button and the loading state). `apiClient` sends the access token in the `Authorization` header. The e2e tests store a signed-in User before each test, so every existing e2e test keeps working. `pnpm dev:offline` and the console snippet in `docs/local-development.md`.
- **Scenarios:** rule 1: "Signed out, opens the to-do screen", "Signed out, unknown address". Rule 3: "Signed in, opens the Sign-in Page". Rule 5: "Reload", "New tab", "Reload after the access token expired". Rule 12: "First sign-in".

### 05 - "Continue with Google" and the callback

- **Blocked by:** 04
- **What it delivers:** The click goes to Cognito's `/oauth2/authorize`. The callback page at `/auth/callback` stores the User and goes to `/`, or goes to `/sign-in` with "Could not sign you in. Try again." Rule 3's callback cases for a signed-in person.
- **Scenarios:** rule 2: "The click", "The return". Rule 4: "Canceled at Google", "The token request fails", "A wrong `state`", "Another click".

### 06 - The Privacy Policy Page

- **Blocked by:** 05
- **What it delivers:** The Privacy Policy Page at `/privacy` with the short policy, the "Privacy Policy" link on the Sign-in Page, and the footer link that reads "Back to sign in" or "Back to todos".
- **Scenarios:** rules 14 and 15: "Signed out", "Signed in", "The footer link", "Back, signed out", "Back, signed in".

### 07 - A failed renewal or a `401` ends the session

- **Blocked by:** 06
- **What it delivers:** A failed renewal and a `401` from a todos request delete the stored User and show "Your session ended. Sign in again." On `/privacy`, a failed renewal keeps the person on `/privacy`. A `401` shows no pop-up message.
- **Scenarios:** rule 7: "The refresh token expired", "On the Privacy Policy Page", "Cognito can't be reached". Rule 13: "Loading the list", "A change".

### 08 - The avatar and "Sign out"

- **Blocked by:** 07
- **What it delivers:** The header's avatar with its letter, accessible name and tooltip, and the "Sign out" button: revoke with a 5-second limit, the cleared query cache, the deleted stored User and Cognito's `/logout`.
- **Scenarios:** rule 8: "A name", "A lowercase name", "No name". Rule 9: "Sign out", "The revoke request fails", "After signing out".

### 09 - Cognito and the JWT authorizer in AWS

- **Blocked by:** 08
- **What it delivers:** Cognito in `infra/modules/app/cognito.tf`: the user pool, the app client, the Google identity provider from Parameter Store, and the custom domain. API Gateway's JWT authorizer on every todos route. The Terraform outputs, and the deploy scripts that build the React front end with them. `frontend/.env` lists the new names. The deploy roles get `cognito-idp`, `ssm`, `wafv2` and `pricingplanmanager`. First-time setup steps 1, 2, 5 and 6. The cleanup checklist.
- **Scenarios:** None. "Verified another way": rule 2 (the real sign-in), rule 6, rule 9 (Cognito's side) and rule 10.

### 10 - Staging without the password, with `noindex`

- **Blocked by:** 09
- **What it delivers:** The Staging Password goes: the password check and its tests, the KeyValueStore, `basic_auth_enabled`, `password_store_arn`, the docs and the glossary term. A viewer response function on Staging adds `x-robots-tag: noindex`. ADR 0004 names ADR 0013. The glossary's **Staging** and **Production** entries match ADR 0013.
- **Scenarios:** rule 19: "The function". "Verified another way": rule 19 (the headers).

### 11 - WAF and the Free flat-rate plan

- **Blocked by:** 10
- **What it delivers:** Each distribution gets a WAF web ACL with the per-IP rate rule, and the Free plan subscription, in `infra/modules/app/waf.tf`. If AWS refuses the plan, the builder follows the spec's fallback.
- **Scenarios:** None. "Verified another way": rule 20.

### 12 - The email forwarder

- **Blocked by:** 11
- **What it delivers:** SES receives mail for `todos.msemko.com`, stores each message for `admin@` in S3 for 30 days, and a Lambda function forwards it to Gmail with the rewritten sender. Everything lives in `infra/account/`. First-time setup steps 3 and 4.
- **Scenarios:** None in a table. Rules 21 to 24, tested with sample SES events at the forwarder's handler, plus "Verified another way".

## Same-file chains

The skill chains two tickets when both change the same file. These files make the chains:

- `e2e/playwright.config.ts`: 01 (`DEV_AUTH`), 03 (`SEED_OWNER_ID`), 04 (the Cognito Vite variables). So 04 waits for 03.
- `.env.example` and `api/dev/invoke.ts`'s message: 02 and 03.
- `frontend/src/routes.tsx`, `frontend/src/main.tsx` and the Sign-in Page: 04, 05, 06, 07 and 08.
- `infra/modules/app/site.tf`, `variables.tf`, `outputs.tf`: 09, 10 and 11.
- `infra/account/main.tf`: 09 (the deploy roles) and 12 (the forwarder's variable).
- `docs/structure.md`: almost every ticket adds or removes a file. This chain makes the whole list one line, from 01 to 12.

Real edges, apart from the files:

- 02 needs 01: without the claims in the dev server's event, every local request and every e2e test fails.
- 09 needs 02 and 08: the JWT authorizer's manual checks need the Route Handlers' Owner, and the real sign-in and sign-out.
- 10 needs 09: without the sign-in, removing the password opens Staging to everyone (Invariant 6).
- 11 needs 10: the Free plan forbids a KeyValueStore (ADR 0016).

## A note on `pnpm dev` during the feature

After ticket 04, `pnpm dev` shows the Sign-in Page, and "Continue with Google" works only after ticket 09's first Staging deploy and `frontend/.env.local`. Between 04 and 09, the developer uses `pnpm dev:offline` (ticket 04). The e2e tests stay green the whole time.

## Prefactoring

I found no prefactoring that pays off. The Owner's tool function (02) and the token step (01) are new code at existing seams, and each ticket adds it in place.

## Questions

❓ **Q1** - **Granularity**: Is the size of the tickets right, or too coarse, or too fine?

➡️ Right. Each ticket has at most 7 scenarios. Ticket 04 is the largest in parts (the packages, the provider, the guard, the page, the `Authorization` header, the e2e stored User and `dev:offline`), but each part is small, and the parts can't prove the guard alone.

**Answer:**
yes

---

❓ **Q2** - **Blocking edges**: Is each edge right? Does each ticket wait only for tickets that really block it?

➡️ Keep the one line from 01 to 12. Without the `docs/structure.md` chain, three tickets could start earlier: 04 after 01, 12 after 09, and the Terraform of 09 before the frontend. `/forge:implement` runs one ticket at a time, so the line costs nothing.

**Answer:**
yes

---

❓ **Q3** - **Merge or split**: Should any tickets be merged or split? Ticket 04 could split into "the guard and the Sign-in Page" (rules 1, 3 and 12) and "a reload keeps the person signed in" (rule 5). Ticket 09 puts all four deploy-role permissions in one ticket, so that ticket 11 doesn't touch `infra/account/main.tf`.

➡️ No change. Rule 5's scenarios need the stored User and the provider that 04 builds anyway. The four permissions in 09 cost one early `wafv2` and `pricingplanmanager` grant, and save a third change to `infra/account/main.tf`.

**Answer:**
yes

---
