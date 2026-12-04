# Decisions: google-login

## Scope

### Outcome

- **Question:** Is this the one sentence that is true for the user when this feature ships? "A person opens the to-do list website, signs in with their Google account on the new login page, and then sees and changes only their own Todos. The API refuses every todos request that has no valid sign-in."
- **Decision:** Yes, that outcome.
- **Why:** The developer accepted the recommendation.
- **Rejected:** None offered.
- **Source:** questions-round-01.md, Q1

### Smallest useful version

- **Question:** Is this the least that delivers the outcome? (Eight items.)
- **Decision:** Yes, all eight items:
  1. Terraform creates one Cognito user pool, one app client and one domain for Staging, and the same for Production. Google is the only identity provider. Nobody can sign up with an email and a password.
  2. The React front end gets a new Page, the Sign-in Page, built from the "Google Login" design canvas (desktop and phone, light and dark). Its "Continue with Google" button starts the Google sign-in through Cognito.
  3. A person who isn't signed in and opens the to-do screen goes to the Sign-in Page. After the sign-in, the person comes back to the to-do screen.
  4. Each of the five todos Routes (`api/routes.json`) needs a valid Cognito access token. The Route Handlers use the token's `sub` as the `owner_id`, in place of `DEMO_OWNER_ID`. A request with no token or a bad token gets `401`.
  5. The to-do screen gets a sign-out control. The developer added it to the design canvas: the artboards "Todos · signed in" and "Todos · signed in · Mobile" (`design/DESIGN.md`).
  6. A page reload or a new tab doesn't ask the person to sign in again, until the refresh token expires.
  7. Local development and the e2e tests keep working. Later rounds decide how.
  8. The developer creates the Google Cloud project and its OAuth client by hand, once, from a numbered checklist that Claude gives when the step comes.
- **Why:** The developer accepted the recommendation, and designed the sign-out control.
- **Rejected:** None offered.
- **Source:** questions-round-01.md, Q2

### Out of scope

- **Question:** Should this feature leave out nine items that someone could expect from "the whole login system"?
- **Decision:** Leave out eight items:
  1. Sign-up and sign-in with an email and a password.
  2. Other identity providers, such as Apple, Microsoft or GitHub.
  3. A profile page, or the person's Google photo in the header.
  4. Deleting an account, and exporting a person's data, in the React front end. (The privacy policy promises both on request by email.)
  5. Sharing a list, or a Todo, between Users.
  6. Roles, such as an admin who sees every User's Todos.
  7. Multi-factor authentication beyond what Google itself asks for.
  8. "Sign out everywhere", which revokes the sessions on every device.

  Item 9 changes. The "Terms" link is removed from the design's footer. A Privacy Policy Page is in scope: a separate Page in the same design as the Sign-in Page, which shows a short privacy policy. Round 2 settles its text and design.
- **Why:** The developer wants the privacy policy in place, "so we can just have our i's dotted there". Google calls a privacy policy link "required for all external production apps", and brand verification needs it. Google treats terms as optional.
- **Rejected:** A terms page: Google doesn't ask for one, and the project has no terms to state.
- **Source:** questions-round-01.md, Q3

### Extra rounds

- **Question:** Should the scenarios round and the prior art question run?
- **Decision:** Yes, both.
- **Why:** The developer accepted the recommendation. The feature has many behaviors that a builder would otherwise decide alone. The project has existing Pages, Route Handlers and Terraform code to copy from.
- **Rejected:** None offered.
- **Source:** questions-round-01.md, Q5

## Invariants

- **Source:** questions-round-01.md, Q4. The developer kept eleven of the twelve proposed items. Item 9 changes: log retention stays, and the throttling changes. Round 2 changed item 8 and item 9 again.

1. The five todos Routes keep their methods, paths, request bodies and success responses (`api/routes.json`, `common/src/todos.ts`). The only new response is `401` for a missing or bad token.
2. A change that names an older Version still fails with `version_conflict` (`setTodoCompleted` in `api/src/resources/todos/todos-repository.ts`).
3. A failed change still shows its pop-up message from the `MutationCache` in `frontend/src/query-client.ts`, with the texts in `frontend/src/api/error-text.ts`.
4. The Home Page keeps its layout, filters, footer and theme toggle (`frontend/src/pages/Home/Home.tsx`, `frontend/src/components/`). The header's avatar and "Sign out" button from the design are the only additions.
5. The theme toggle keeps its behavior and its stored choice (`frontend/src/components/ThemeToggle/`). The Sign-in Page uses the same theme.
6. Random visitors still can't use Staging. Only the Google accounts on the Staging Google project's test list can sign in. The Staging Password goes (The Staging Password, questions-round-03.md, Q1).
7. Production stays open to everyone (`infra/envs/prod/main.tf`). Anyone with a Google account can sign in.
8. Every request that reaches Lambda still logs one line with its Outcome (`api/src/router/router.ts`, `docs/logging.md`). A request that API Gateway refuses for a missing, expired or forged token never reaches Lambda. API Gateway's access log records it with its `correlation_id` and status `401` (`aws_apigatewayv2_stage.default` in `infra/modules/app/main.tf`). (Changed by Where the API checks the token, questions-round-02.md, Q1.)
9. Log retention stays at 14 days, and the throttling stays at rate 10 and burst 20 (`infra/modules/app/main.tf`). (Changed by The throttling values, questions-round-03.md, Q2.)
10. The e2e tests run only against DynamoDB Local (`e2e/playwright.config.ts`, `DATABASE: "local"`).
11. The monthly cost budget of 10 USD and its alerts stay (`infra/account/`).
12. The Production table keeps its deletion protection and point-in-time recovery (`infra/envs/prod/main.tf`).

## Token check

### Where the API checks the token

- **Question:** Which part of the system checks the access token on each todos request?
- **Decision:** In AWS, API Gateway's JWT authorizer checks the token on each todos route. It uses the user pool's issuer URL and the app client's client ID. A missing, expired or forged token gets `401` from API Gateway, and Lambda never runs. Lambda reads `sub` from `event.requestContext.authorizer.jwt.claims`. Locally, the Express dev server (`api/dev/server.ts`) plays API Gateway's part: it reads `sub` from the token's payload and checks `exp`, with no signature check and no package. An expired token gets `401` locally too. Both dev servers listen only on `localhost`.
- **Why:** The check in AWS is configuration with no code, and bad requests never start Lambda. The dev server needs only a few lines. Only programs on the developer's laptop can reach it, so a signature check there protects nothing. The expiry check keeps the React front end's refresh code running locally.
- **Rejected:** Lambda checks with `aws-jwt-verify` (bad requests start Lambda, and a package serves only one check). Both checks (two checks to keep in agreement). A full `aws-jwt-verify` check in the dev server (a package for no protection on `localhost`).
- **Source:** questions-round-02.md, Q1, and the chat before it.

## Sign-in in the React front end

### The sign-in library

- **Question:** Should the React front end use `react-oidc-context` (version 3.3.1) with `oidc-client-ts` (version 3.5.0)?
- **Decision:** Yes. `oidc-client-ts` runs the sign-in, stores and refreshes the tokens, and signs out. `react-oidc-context` gives `<AuthProvider>` and `useAuth()`. The developer approved both packages.
- **Why:** Small, standard OIDC libraries that work with Cognito.
- **Rejected:** AWS Amplify (large, its own configuration, many unused services). No library (security-sensitive code to write and test).
- **Source:** questions-round-02.md, Q2

### Where the browser keeps the tokens

- **Question:** Should the tokens live in `localStorage`?
- **Decision:** Yes.
- **Why:** Scope item 6 needs it: a new tab or a reload doesn't ask the person to sign in again. The project loads no third-party scripts, and React escapes every Todo title.
- **Rejected:** `sessionStorage` (a redirect through Cognito in each new tab). Memory only (a redirect on each reload too).
- **Source:** questions-round-02.md, Q3

### What "Sign out" does

- **Question:** Should signing out do all three levels: delete the tokens, revoke the refresh token at Cognito, and end Cognito's session through `/logout`?
- **Decision:** Yes, all three. The browser comes back to the Sign-in Page.
- **Why:** The developer accepted the recommendation.
- **Rejected:** Only deleting the tokens (the person can come back without Google's screen while Cognito's session lasts).
- **Source:** questions-round-02.md, Q9

### The query cache after "Sign out"

- **Question:** Should "Sign out" clear TanStack Query's cache?
- **Decision:** Yes. "Sign out" clears the whole query cache (`frontend/src/query-client.ts`), before the browser goes to Cognito.
- **Why:** One person's Todos never show for another person on the same tab.
- **Rejected:** Keep the cache.
- **Source:** questions-round-07.md, Q2

### Other open tabs after "Sign out"

- **Question:** Should another open tab keep working until it reloads or its access token expires?
- **Decision:** Yes. API Gateway's JWT authorizer doesn't check revocation, so another tab's access token keeps working for at most 1 hour. A reload shows the Sign-in Page. An expired access token fails to renew, and rule 7 applies.
- **Why:** "Sign out everywhere" is out of scope, and an open tab on the same computer is a small risk.
- **Rejected:** Tab 2 watches the `storage` event and shows the Sign-in Page at once.
- **Source:** questions-round-07.md, Q3

### How the React front end gets Cognito's settings

- **Question:** Should the deploy build the React front end after `terraform apply`, with Cognito's settings from the Terraform outputs as Vite variables?
- **Decision:** Yes. `pnpm deploy:staging` and `pnpm deploy:prod` build the API, run `terraform apply`, then build the React front end with Cognito's settings from the Terraform outputs, then run `bin/upload-frontend.sh`. The settings are `VITE_COGNITO_DOMAIN` and `VITE_COGNITO_CLIENT_ID`, plus any other value that the sign-in library needs, such as the issuer URL. Locally, the gitignored `frontend/.env.local` holds Staging's values. The e2e config passes its own values in the `webServer` `env` block.
- **Why:** The client ID exists only after `terraform apply`. One mechanism, `import.meta.env`, which the project already uses, and no extra request on each page load. The two values are not secrets.
- **Rejected:** A runtime `auth-config.json`, written by `bin/upload-frontend.sh` and fetched before `<AuthProvider>` renders.
- **Source:** questions-round-07.md, Q1

### Filling in `frontend/.env.local`

- **Question:** How does the developer fill in `frontend/.env.local` with Staging's values?
- **Decision:** The first-time setup checklist gets a step after the first Staging deploy: copy `VITE_COGNITO_DOMAIN`, `VITE_COGNITO_CLIENT_ID` and the other values from `terraform output` in `infra/envs/staging/` into `frontend/.env.local`. The committed `frontend/.env` lists the names in a comment, as it does today for `VITE_API_BASE_URL`.
- **Why:** A one-time copy needs no new script.
- **Rejected:** A script that writes `frontend/.env.local` from the Terraform outputs.
- **Source:** spec-review round-01, Q4

### The Sign-in Page's message after a reload

- **Question:** Does the Sign-in Page's message survive a reload of `/sign-in`?
- **Decision:** No. The message shows once. A reload of `/sign-in` shows the page with no message.
- **Why:** The address stays `/sign-in`, as the rules say, and an old message doesn't come back.
- **Rejected:** The message stays until the next click, with the reason in the address, such as `/sign-in?reason=session-ended`.
- **Source:** spec-review round-02, Q1

### A failed renewal on the Privacy Policy Page

- **Question:** What happens when a renewal fails while the person reads `/privacy`?
- **Decision:** The stored User is deleted, and the person stays on `/privacy`. The footer link changes to "Back to sign in". No message shows.
- **Why:** The page needs no sign-in, so the reader isn't interrupted.
- **Rejected:** `/sign-in` with "Your session ended. Sign in again.", as on `/`.
- **Source:** spec-review round-02, Q2

### A signed-in person on `/auth/callback`

- **Question:** What does a signed-in person see on `/auth/callback` with no sign-in in progress?
- **Decision:** The person goes to `/`, as on `/sign-in`. Rule 4's failures apply only to a signed-out person.
- **Why:** Nothing failed for this person, so no error should show.
- **Rejected:** `/sign-in` with the error, then `/`.
- **Source:** spec-review round-02, Q3

### A signed-in person whose callback is in progress

- **Question:** What does a signed-in person see when a sign-in at `/auth/callback` is in progress, for example from a second tab?
- **Decision:** Rule 2 and rule 4 apply as usual. A success stores the new User and goes to `/`. A failure keeps the stored User and goes to `/`, with no error text.
- **Why:** A failed second sign-in doesn't end a working session. A success replaces the User, which matters when the person picked another Google account.
- **Rejected:** A failure deletes the stored User and shows the error on `/sign-in`. Every visit by a signed-in person goes to `/` with no token request.
- **Source:** spec-review round-03, Q1

### Names that count as no name for the avatar

- **Question:** Which names count as "no name" for the avatar?
- **Decision:** An empty name, or a name of only spaces, counts as no name, so the email's first letter shows. A first character that isn't a letter shows as it is, such as `7` or `🙂`.
- **Why:** It is simple, and it never shows a blank avatar.
- **Rejected:** The first letter in the name, in any alphabet, with digits, emoji and other characters skipped.
- **Source:** spec-review round-03, Q2

### How long "Sign out" waits for the revoke request

- **Question:** How long does "Sign out" wait for the revoke request?
- **Decision:** At most 5 seconds. Then "Sign out" goes on as after a failed revoke.
- **Why:** The revoke usually finishes, and a slow Cognito never traps the person on the to-do screen.
- **Rejected:** No limit. No wait at all.
- **Source:** spec-review round-03, Q3

## Local development and the e2e tests

### Signing in during local development

- **Question:** How does `pnpm dev` sign in, when Cognito has no local version?
- **Decision:** The real sign-in, against Staging's user pool. Staging's app client also allows `http://localhost:9000/auth/callback` and a local sign-out URL. Locally, the developer is their own Staging User, with their Staging `sub`. The local Todos stay in DynamoDB Local.
- **Why:** Sign-in, refresh and sign-out bugs show up on the laptop, not on Staging after a deploy. The React front end runs one code path everywhere. The developer wants to check the full sign-in and sign-out locally.
- **Rejected:** The button bypass (no real sign-in, refresh or sign-out locally, and a dev-only branch in the sign-in code). A third user pool for development (more setup, and a single developer gains little).
- **Source:** questions-round-02.md, Q4, and the chat before it.

### Signing in during the e2e tests

- **Question:** How do the Playwright tests get a signed-in User?
- **Decision:** An e2e setting in the dev server. Only the e2e config (`e2e/playwright.config.ts`) sets it, next to `DATABASE: "local"`. With the setting, the dev server ignores the token, and uses a fixed e2e `sub` for every request. Before a test, Playwright stores a signed-in User in `localStorage`, with a fixed string as the token and an expiry far in the future. The fixture in `e2e/fixtures.ts` and the readiness check keep working with no token. Tests of "Continue with Google" and "Sign out" catch the trips to Cognito with `page.route`. A manual check on Staging covers the real exchange with Cognito and Google, the token refresh and API Gateway's real `401`.
- **Why:** The tests stay fully local (invariant 10), and CI needs no new secrets. Neither the Lambda code nor the React front end gets e2e code.
- **Rejected:** A test key that signs real tokens (more setup for no gain once the dev server only reads the token). A test user with a password (out of scope, and needs AWS). A fake OIDC server (the most work).
- **Source:** questions-round-02.md, Q5, and the chat before it.

### Contributors without Staging access

- **Question:** How does a contributor without Staging access use the app in a browser?
- **Decision:** A new root script, `pnpm dev:offline`, starts `pnpm dev` with `DEV_AUTH=e2e` and the e2e config's fake Cognito values as shell variables. `docs/local-development.md` gives a console snippet that writes a fake stored User to `localStorage`, as the e2e tests do. The contributor sets `SEED_OWNER_ID=e2e-user` in the root `.env`. "Continue with Google" and "Sign out" don't work in this mode. `pnpm dev:offline` is the second place that sets the e2e setting, next to `e2e/playwright.config.ts`.
- **Why:** A contributor can work in the browser without a Google account on the Staging test list. No code goes into `frontend/src/`, so ADR 0014 stays as it is.
- **Rejected:** Only the real sign-in, with docs (a contributor without access can't use `pnpm dev`). A dev-only block in `frontend/src/main.tsx` (needs a change to ADR 0014). A local fake sign-in server (the most work, and a new dependency).
- **Source:** spec-review round-01, Q7, and the chat before it.

### The e2e setting's name

- **Question:** What is the e2e setting's name and value?
- **Decision:** `DEV_AUTH=e2e`.
- **Why:** The name says that only the dev server reads it.
- **Rejected:** `AUTH=e2e`.
- **Source:** spec-review round-01, Q2

### The Owner in the sample events for `pnpm invoke`

- **Question:** What `sub` do the sample events in `api/dev/sample-events/` carry for `pnpm invoke`?
- **Decision:** `api/dev/invoke.ts` puts `SEED_OWNER_ID` from the root `.env` into the event's claims. The JSON files stay without a `sub`. `pnpm invoke` then acts on the Seed's Todos.
- **Why:** The developer sees the Demo Todos that `pnpm db:reset` writes, and the files hold no person's ID.
- **Rejected:** A fixed `sub` in each JSON file, such as `sample-owner`.
- **Source:** spec-review round-01, Q5

## Google and Cognito

### Google projects for the two Environments

- **Question:** Should Staging and Production each get their own Google Cloud project, with its own OAuth client?
- **Decision:** Yes. The Staging project stays in Testing mode: only the Google accounts on its test list can sign in to Staging. The developer adds a client's account to that list to share Staging. The Production project is published. The Staging Password goes (The Staging Password).
- **Why:** Google's publishing status belongs to a project. Testing mode keeps Staging's data closed to strangers.
- **Rejected:** One published project for both (any Google account could sign in to Staging).
- **Source:** questions-round-02.md, Q6

### Where the Google client secret lives

- **Question:** Where does Terraform read the Google client secret from?
- **Decision:** AWS Systems Manager Parameter Store. The developer puts the secret in by hand, once per Environment, as a `SecureString` parameter. Terraform reads it with a data source, and creates the Google identity provider. The client ID, the scopes and the attribute mapping live in the Terraform code. The CI deploy roles get permission to read the parameter (`local.deploy_policy` in `infra/account/main.tf`).
- **Why:** One manual value per Environment, and every other Google setting in code. The first deploy works in one run. It follows ADR 0004: the secret goes into AWS by hand, and stays out of git.
- **Rejected:** A GitHub secret plus a laptop variable (two copies). The Google settings by hand in the Cognito console (every field by hand, and the first deploy fails until Google exists).
- **Source:** questions-round-02.md, Q7, and the chat before it.

### Cognito's domain

- **Question:** Should each user pool use a free Cognito prefix domain for now?
- **Decision:** No. Each user pool gets a custom domain now: `auth.todos.msemko.com` for Production and `auth.todos-staging.msemko.com` for Staging, each with an ACM certificate and a Route 53 record.
- **Why:** The person sees the project's own domain in the address bar and on Google's screen, not `amazoncognito.com`.
- **Rejected:** The prefix domain now and the custom domain in a follow-up.
- **Source:** questions-round-02.md, Q8

### Looking up a User by email

- **Decision:** The Google identity provider maps Google's `email` into Cognito's `email` attribute. The developer can then find a person's `sub` by their email, in the Cognito console or with `aws cognito-idp list-users --filter`.
- **Why:** The developer asked how to match a person's email to their `sub` when the person asks about their account.
- **Source:** chat during round 2.

### The deployed callback and sign-out URLs

- **Question:** Which callback and sign-out URLs do the deployed app clients allow?
- **Decision:** Production's app client allows `https://todos.msemko.com/auth/callback` and `https://todos.msemko.com/sign-in`. Staging's app client allows `https://todos-staging.msemko.com/auth/callback` and `https://todos-staging.msemko.com/sign-in`, plus `http://localhost:9000/auth/callback` and `http://localhost:9000/sign-in`.
- **Why:** The paths match the local paths, and the hosts are the two sites' domains.
- **Rejected:** Other URLs.
- **Source:** spec-review round-01, Q3

## Data

### The Demo Owner's Todos in AWS

- **Question:** Should the Todos with `owner_id = "demo-owner"` stay in the Staging and Production tables, unseen?
- **Decision:** Yes, leave them. Production has no Seed, but every Todo created there so far has `owner_id = "demo-owner"`.
- **Why:** No code and no step. The developer can delete them by hand at any time.
- **Rejected:** Delete them from a checklist. Move them to the developer's User with a script.
- **Source:** questions-round-02.md, Q10

### The Seed's Owner

- **Question:** Should the Seed write the Demo Todos under an owner ID that the root `.env` names?
- **Decision:** Superseded by The Seed's Owner is required. (Was: a setting `SEED_OWNER_ID` in the root `.env`, with `"demo-owner"` as the fallback.)
- **Why:** After a reset, the developer signs in locally and sees the Demo Todos as their own, as today.
- **Rejected:** The Seed always writes under `"demo-owner"`.
- **Source:** questions-round-03.md, Q4

### The Seed's Owner is required

- **Question:** Rule 18: with `SEED_OWNER_ID` in the root `.env`, the Seed writes the Demo Todos under that ID, and without it, under `"demo-owner"`. Is the rule right?
- **Decision:** No. `SEED_OWNER_ID` is required. `pnpm db:reset` and `pnpm seed:staging` write the Demo Todos under `SEED_OWNER_ID`, and never under `"demo-owner"`. Without the setting, both fail. The e2e config sets `SEED_OWNER_ID: "e2e-user"` next to `DATABASE: "local"`, because CI has no root `.env` (questions-round-06.md, Q1). `.env.example` explains how to find the Staging `sub` for a new clone.
- **Why:** After this feature, nothing reads `"demo-owner"`. Demo Todos under it would be invisible.
- **Rejected:** `"demo-owner"` as the fallback.
- **Source:** questions-round-05.md, Q2

## Throttling

### When the throttling changes

- **Question:** When should the throttling go?
- **Decision:** Superseded by The throttling values. (Was: raise the values in this feature, to values that round 3 settles.)
- **Why:** The developer wants the limits to fit Production use.
- **Rejected:** Keep the throttling and change it in a follow-up. Remove it.
- **Source:** questions-round-02.md, Q11

### The throttling values

- **Question:** Should the throttling stay at rate 10 and burst 20?
- **Decision:** Yes, keep rate 10 and burst 20.
- **Why:** Rate 10 allows about 864,000 requests a day, which fits real use. No rate that allows real use keeps a month-long flood under 10 USD. A higher rate makes a flood cost more, faster. The flood protection (Flood protection) and the budget alerts cover floods.
- **Rejected:** Rate 20 and burst 40. Other values.
- **Source:** questions-round-03.md, Q2

## Staging access

### The Staging Password

- **Question:** Should Staging drop the Staging Password and every part of it?
- **Decision:** Yes. Staging answers with `X-Robots-Tag: noindex`, so that search engines don't index it. These go: the password check in `infra/modules/app/cloudfront-site-gate.js` and its tests in `infra/tests/cloudfront-site-gate.test.ts`, the KeyValueStore `aws_cloudfront_key_value_store.password`, the variable `basic_auth_enabled`, the output `password_store_arn`, the password commands in `docs/local-development.md`, and the term **Staging Password** in `GLOSSARY.md`. A new ADR replaces ADR 0004. ADRs 0005, 0006 and 0007 keep their text as history. The CloudFront Function stays, for the path rewrites to `index.html`.
- **Why:** Only the Google accounts on Staging's test list can sign in, and the API refuses requests without a valid token. The `Authorization` header conflict disappears. The Free flat-rate plan doesn't support KeyValueStore (Flood protection).
- **Rejected:** Drop the password with no `noindex` header. Keep the password on the pages only. Keep the password everywhere, with the access token in another header.
- **Source:** questions-round-03.md, Q1

### The `noindex` header

- **Question:** Should a second CloudFront Function on Staging's distribution add `X-Robots-Tag: noindex` to every response?
- **Decision:** Yes. A second CloudFront Function, only on Staging's distribution, runs at viewer response and adds `X-Robots-Tag: noindex` to every response: the pages, the files and `/api/*`.
- **Why:** The Free flat-rate plan forbids custom response headers policies. The existing function runs at viewer request, so it can't change a response. The header needs no difference between the two builds.
- **Rejected:** A `<meta name="robots">` tag in Staging's build. A `robots.txt` with `Disallow: /`. No `noindex`.
- **Source:** questions-round-04.md, Q1

## Privacy Policy Page

### The privacy policy's text

- **Question:** Should the Privacy Policy Page show the short policy plus the five GDPR sections?
- **Decision:** Only the short policy: every section of `privacy-policy.md` except those marked "Option A only". The contact address is `admin@todos.msemko.com`. This feature builds that address as an SES forwarder to the developer's own Gmail address (The email forwarder).
- **Why:** The developer chose the short policy.
- **Rejected:** The short policy plus the GDPR sections.
- **Source:** questions-round-02.md, Q12

### The Privacy Policy Page's design

- **Question:** Should Claude add two artboards to the "Google Login" canvas, "Privacy policy" and "Privacy policy · Mobile", for the developer to review before the spec?
- **Decision:** Yes. The page copies the Sign-in Page's background, header, column and card, with the policy text in the card. Its address is `/privacy`, and it needs no sign-in.
- **Why:** The developer accepted the recommendation.
- **Rejected:** No design. The developer designs the page.
- **Source:** questions-round-02.md, Q13

### The footer text on the Sign-in Page

- **Question:** Should the footer say "Read our Privacy Policy.", with "Privacy Policy" as the link to `/privacy`?
- **Decision:** Yes. The "Terms" link is gone.
- **Why:** The project has no terms page.
- **Rejected:** "By continuing you agree to the Privacy Policy." Other text.
- **Source:** questions-round-02.md, Q14

## Email forwarder

### The email forwarder

- **Question:** Should the SES email forwarder for `admin@todos.msemko.com` become its own follow-up feature?
- **Decision:** No. Build the forwarder in this feature. An MX record sends mail for `todos.msemko.com` to SES. SES verifies `todos.msemko.com` with DKIM records in Route 53. A receipt rule stores each message for `admin@` in an S3 bucket and starts a small Lambda function. The function rewrites the sender and sends the message on to the developer's Gmail address through SES. The forwarder lives in `infra/account/`, because one account and region have only one active receipt rule set (ADR 0011: applied from the laptop).
- **Why:** The developer chose to build it now, so that the privacy policy's address works from the first deploy.
- **Rejected:** Defer it to a follow-up feature, with the Gmail address in the policy until then. A third-party forwarding service, such as ImprovMX.
- **Source:** questions-round-03.md, Q3

### The forwarding address

- **Question:** Should the Gmail address that receives the forwarded mail be a new variable in `infra/account/terraform.tfvars`?
- **Decision:** Yes. A new variable, such as `forward_to_email`, in the gitignored `infra/account/terraform.tfvars`, next to `alert_email`. SES stays in its sandbox. Terraform creates the verification request for the address, and the developer clicks the link in AWS's email once.
- **Why:** The address never reaches git. One name means one thing.
- **Rejected:** Use `alert_email` for both.
- **Source:** questions-round-04.md, Q5

### Spam and viruses

- **Question:** Should the forwarder drop each message that SES marks as spam or as a virus?
- **Decision:** Yes. The function reads SES's spam and virus verdicts, and doesn't forward a message with a failed verdict. The message stays in the S3 bucket until the lifecycle rule deletes it.
- **Why:** The address appears on a public page, so it gets spam.
- **Rejected:** Forward every message, and let Gmail's filter decide.
- **Source:** questions-round-04.md, Q6

### Which verdicts stop the forwarding

- **Question:** Which SES verdicts stop the forwarding?
- **Decision:** Only `FAIL`, in the spam or the virus verdict. `GRAY` and `PROCESSING_FAILED` messages go on to Gmail.
- **Why:** A real message isn't lost when SES is unsure. Gmail's spam filter still checks it.
- **Rejected:** Every value except `PASS`.
- **Source:** spec-review round-02, Q4

### How long the bucket keeps each message

- **Question:** Should the S3 bucket delete each stored message after 30 days?
- **Decision:** Yes. A lifecycle rule deletes each message after 30 days. The privacy policy gets one more item under "What I store": "Emails that you send to `admin@todos.msemko.com`. A copy goes to my inbox, and the stored original is deleted after 30 days."
- **Why:** The stored originals are personal data, so the policy names them.
- **Rejected:** 7 days. Keep every message.
- **Source:** questions-round-04.md, Q7

### Replies and the forwarded message

- **Question:** Should replies come from the developer's Gmail address, with "send as `admin@todos.msemko.com`" out of scope?
- **Decision:** Yes. The function rewrites each message: **From** `"<original sender's name> via TODO" <admin@todos.msemko.com>`, **Reply-To** the original sender's address. The subject and the body stay as they are. Replies from Gmail come from the developer's Gmail address.
- **Why:** SES can send only from a verified domain. "Send as" needs SMTP credentials and SES production access, which AWS reviews by hand.
- **Rejected:** "Send as `admin@todos.msemko.com`" in this feature.
- **Source:** questions-round-04.md, Q8

### The From name when the sender has none

- **Question:** What does the forwarded message's From show when the sender's address has no display name?
- **Decision:** The sender's address in place of the name: `"ana@example.com via TODO" <admin@todos.msemko.com>`.
- **Why:** Gmail's inbox then still shows who wrote the message. Reply-To has the address anyway.
- **Rejected:** Only `"via TODO"`.
- **Source:** spec-review round-01, Q6

## Flood protection

### The CloudFront flat-rate plan

- **Question:** Should the CloudFront Free flat-rate plan, with a WAF per-IP rate limit, become its own follow-up feature?
- **Decision:** No. Add it to both distributions in this feature. Each distribution gets a WAF web ACL with a per-IP rate-based rule (`aws_wafv2_web_acl`). Each also gets a subscription `aws_pricingplanmanager_subscription` with `plan_tier = "FREE"`. The deploy roles' policy (`local.deploy_policy` in `infra/account/main.tf`) gets `wafv2` and `pricingplanmanager`.
- **Why:** The plan caps CloudFront's cost at 0 USD with no overage. Requests that WAF blocks never reach API Gateway. Claude checked the distribution against the Free plan: the `/api/*` behavior, the managed policies, the CloudFront Function, Origin Access Control and the account are all eligible. The KeyValueStore goes with the Staging Password.
- **Rejected:** Defer it to a follow-up feature. Neither now nor later, with the budget alerts as the only protection.
- **Source:** questions-round-03.md, Q5. Two points stay unproven until the first subscription: the managed cache policies, and two plans that share the apex domain `msemko.com`. The first deploy with the plan goes to Staging.

### The WAF rate limit

- **Question:** Should WAF block an IP address that sends more than 300 requests in 5 minutes, on both distributions?
- **Decision:** Yes. 300 requests in 5 minutes for each IP address, counted over every request to the distribution. WAF answers `403 Forbidden` until the address's count falls below the limit.
- **Why:** Real use stays far below 300. One flooding address gets at most about 1 request per second.
- **Rejected:** 1,000 requests in 5 minutes. Another value.
- **Source:** questions-round-04.md, Q2

### The WAF rules

- **Question:** Should each web ACL hold only the rate rule, with no AWS managed rule sets?
- **Decision:** Yes, only the rate rule.
- **Why:** The API already rejects bad bodies with zod, the table is DynamoDB, and React escapes every title. The Core rule set can block Todo titles that contain code, such as `<script>`. The Free plan has no WAF request logs to show why.
- **Rejected:** The rate rule plus AWS's "Core rule set".
- **Source:** questions-round-04.md, Q3

### If AWS refuses the subscription

- **Question:** If AWS refuses the Free plan for a distribution, should this feature ship without the plan, and move the plan to a follow-up?
- **Decision:** Yes. The builder removes the subscription and the web ACL from the feature, records the refusal's message, and the plan becomes a follow-up feature.
- **Why:** The sign-in doesn't need the plan. A web ACL without the plan costs about 6 USD a month for each distribution, above the 10 USD monthly limit for two.
- **Rejected:** Hold the release until the plan works. Keep the web ACL on Production only, with pay-as-you-go pricing.
- **Source:** questions-round-04.md, Q4

## Naming

### Sign in and sign out

- **Question:** Should the project use one pair of words everywhere?
- **Decision:** Yes. The glossary has **Sign In** and **Sign Out**, with "log in", "login" and "log out" under _Avoid_. The new Page is the **Sign-in Page** (`frontend/src/pages/SignIn/`). The header button says "Sign out", in place of the design's "Log out".
- **Why:** The screen then uses the same pair as the card's title, "Sign in".
- **Rejected:** Keep "Log out" on the button. Use "log in" and "log out" everywhere.
- **Source:** questions-round-02.md, Q15

## Deferred

### "Send as `admin@todos.msemko.com`"

- **Why deferred:** It needs SMTP credentials, Gmail's "Send mail as" setup, and SES production access, which AWS reviews by hand and can refuse.
- **Cost to add later:** No change to the forwarder. A Terraform SMTP user or credentials, the production access request, and a checklist for Gmail.
- **Source:** questions-round-04.md, Q8

### A listener that signs out other tabs at once

- **Why deferred:** "Sign out everywhere" is out of scope. Another tab works for at most 1 hour after a sign-out.
- **Cost to add later:** a listener for the browser's `storage` event, and an e2e test with two tabs. No other change.
- **Source:** questions-round-07.md, Q3

## The shared understanding

### The summary

- **Question:** Is the shared-understanding summary right? (questions-round-08.md, Q1)
- **Decision:** Mostly. The developer added two items:
  1. **A cleanup at the end of the work** that deletes the Demo Owner's Todos (`owner_id = "demo-owner"`) in Staging and locally. Settled in round 9 (What Seed Staging deletes, How the cleanup runs).
  2. **A document in the feature folder** that explains, step by step, how the e2e setting travels through the project. It also explains how the e2e tests run without Cognito. Claude wrote it: `e2e-without-cognito.md`.
- **Source:** questions-round-08.md, Q1

### The spec review's paraphrase

- **Question:** Does reviewer A's paraphrase of the spec match what the developer intends to build?
- **Decision:** Yes.
- **Source:** spec-review round-01, Q1

### What Seed Staging deletes

- **Question:** Should `pnpm seed:staging` delete only the Todos of `SEED_OWNER_ID` and of `"demo-owner"`, and leave every other User's Todos?
- **Decision:** Yes. `pnpm seed:staging` deletes only the Todos whose `owner_id` is `SEED_OWNER_ID` or `"demo-owner"`, then writes the Demo Todos under `SEED_OWNER_ID`. Every other User's Todos in Staging stay. The warning names the two owner IDs. Today's `deleteEveryTodo` in `api/dev/seed-staging.ts` changes to match.
- **Why:** After this feature, Staging holds the Todos of every person on the test list, such as a client. The first run after this feature also deletes the Demo Owner's Todos in Staging.
- **Rejected:** Keep deleting every Todo in Staging.
- **Source:** questions-round-09.md, Q1. The developer first answered B, then changed the answer to A in chat.

### How the cleanup runs

- **Question:** Should the cleanup be one step in the feature's closing checklist, with Production left as it is?
- **Decision:** Yes. The closing checklist has two steps: `pnpm db:reset` locally, and `pnpm seed:staging` after the Staging deploy. Both delete the Demo Owner's Todos with no new code. Production keeps its Demo Owner's Todos, unseen (The Demo Owner's Todos in AWS).
- **Why:** The developer accepted the recommendation.
- **Rejected:** Also delete the Demo Owner's Todos in Production.
- **Source:** questions-round-09.md, Q2

### The ADRs

- **Question:** Which decisions get an ADR?
- **Decision:** Four, as recommended: ADR 0013 (Staging is protected by the sign-in, which supersedes ADR 0004), ADR 0014 (API Gateway's JWT authorizer checks every token), ADR 0015 (the Cognito `sub` is each Todo's Owner) and ADR 0016 (the CloudFront Free flat-rate plan with a WAF rate rule).
- **Rejected:** ADRs for the token storage, the local sign-in and the forwarder's place: `decisions.md` and the code make them clear, and they are easier to change.
- **Source:** questions-round-08.md, Q2

## Prior Art

- **Question:** Should each new part copy the existing code in the table of questions-round-05.md, Q1, within the limits in its last column?
- **Decision:** Yes, as the table says. In short:
  - **The Sign-in Page and the Privacy Policy Page:** copy `frontend/src/pages/NotFound/` with `PageLayout`. Not its text or its link.
  - **The callback page and the guard:** first of their kind. Use `react-oidc-context`'s documented pattern, with no hand-written token exchange.
  - **`<AuthProvider>`:** one more provider in `frontend/src/main.tsx`, with settings from `import.meta.env`.
  - **The `Authorization` header:** an interceptor on `apiClient` (`frontend/src/api/api-client.ts`).
  - **The `401` handling:** the central error place in `frontend/src/query-client.ts`. Not the pop-up message.
  - **The avatar and "Sign out":** copy the shape of `ThemeToggle`. Not its theme logic.
  - **The Owner in the Route Handlers:** a tool function in `api/src/route-handler-tools/`, like `readJsonBody`.
  - **The dev server:** the claims go into the event from `toEvent` (`api/dev/server.ts`). The e2e setting is checked like `DATABASE` (`api/dev/dev-database.ts`).
  - **The signed-in e2e User:** the automatic fixture style of `e2e/fixtures.ts`.
  - **The Seed's Owner:** `SEED_OWNER_ID` comes from the root `.env`, as `DATABASE` does.
  - **Cognito:** first of its kind, in one new file such as `infra/modules/app/cognito.tf`. Its custom domain copies `infra/modules/app/domain.tf`.
  - **The JWT authorizer:** on every route that `aws_apigatewayv2_route.api` generates from `api/routes.json`.
  - **The viewer response function:** copy `aws_cloudfront_function.viewer_request`, a plain `.js` file and its vitest test. Not the password check or the KeyValueStore.
  - **The WAF web ACL and the plan:** first of their kind, in one new file such as `infra/modules/app/waf.tf`.
  - **The email forwarder:** Terraform in `infra/account/` (ADR 0011). The function copies the shape of `aws_lambda_function.api`, its role and its log group. Its code is a plain `.mjs` file that `archive_file` zips, with no build step, and a vitest test in `infra/tests/`. Not the API's esbuild bundle.
  - **The deploy roles:** `cognito-idp`, `ssm`, `wafv2` and `pricingplanmanager` in `local.deploy_policy` (`infra/account/main.tf`).
  - **The new ADR:** replaces ADR 0004, in the ADR format. ADR 0004 gets a line that names its replacement.
- **Source:** questions-round-05.md, Q1

## Rules and Scenarios

Source: questions-round-05.md, Q2 (the rules), and questions-round-06.md (the examples). Values that are marked "Illustration" in the round files are made-up values for the tests. The new texts: "Could not sign you in. Try again." and "Your session ended. Sign in again." The e2e User's `sub` is `e2e-user`.

### Rule 1: A person who isn't signed in sees the Sign-in Page

Why: The to-do screen needs an Owner. The Sign-in Page's address is `/sign-in`.

| Scenario | Given | Then |
| --- | --- | --- |
| Signed out, opens the to-do screen | no stored User; the person opens `/` | the address becomes `/sign-in`, and the Sign-in Page shows "Sign in" and "Continue with Google". No request goes to `/api/todos` |
| Signed out, unknown address | no stored User; the person opens `/nothing-here` | the NotFound Page shows, as today. It needs no sign-in |

### Rule 2: "Continue with Google" signs the person in

Why: One click, with no Cognito page in between. The e2e tests catch both trips with `page.route`. The real sign-in is verified another way.

| Scenario | Given | Then |
| --- | --- | --- |
| The click | the Sign-in Page on `http://localhost:9000/sign-in` | the browser goes to `https://auth.todos-staging.msemko.com/oauth2/authorize`, with `identity_provider=Google`, `response_type=code`, a `code_challenge` with `code_challenge_method=S256`, and `redirect_uri=http://localhost:9000/auth/callback` |
| The return | Cognito sends the browser to `/auth/callback?code=abc123&state=<the stored state>`, and the token request succeeds **(Illustration: the e2e test answers it)** | the address becomes `/`, and the to-do screen shows the User's list. The address no longer holds the code |

### Rule 3: A signed-in person skips the Sign-in Page

Why: Nothing to do there.

| Scenario | Given | Then |
| --- | --- | --- |
| Signed in, opens the Sign-in Page | a stored User whose access token is still valid; the person opens `/sign-in` | the address becomes `/`, and the to-do screen shows |

### Rule 4: A failed or canceled sign-in shows an error

Why: The person knows that the sign-in didn't work, and can try again.

| Scenario | Given | Then |
| --- | --- | --- |
| Canceled at Google | Cognito sends the browser to `/auth/callback?error=access_denied&state=<the stored state>` | the address becomes `/sign-in`, and the Sign-in Page shows "Could not sign you in. Try again." above the button. No User is stored |
| The token request fails | `/auth/callback?code=abc123&state=<the stored state>`, and the token request answers `400` with `{"error":"invalid_grant"}` | the same: `/sign-in` with "Could not sign you in. Try again." |
| A wrong `state` | `/auth/callback?code=abc123&state=not-the-stored-one` | the same. No token request is sent |
| Another click | the error text shows, and the person clicks "Continue with Google" | the browser goes to Cognito again, as in rule 2 |

### Rule 5: A reload or a new tab keeps the person signed in

Why: Scope item 6. The refresh token expires after 30 days. Cognito owns that expiry, and rule 7 covers it.

| Scenario | Given | Then |
| --- | --- | --- |
| Reload | a stored User whose access token expires in 30 minutes; the person reloads `/` | the to-do screen shows the User's list. No request goes to Cognito |
| New tab | the same stored User; the person opens `/` in a new tab | the same |

### Rule 6: The access token renews before it expires, with nothing on the screen

Why: An hour-long session never breaks. Verified another way.

### Rule 7: A failed renewal shows the Sign-in Page

Why: The stored tokens are useless.

| Scenario | Given | Then |
| --- | --- | --- |
| The refresh token expired | a stored User whose access token expired a minute ago; the renewal request to `/oauth2/token` answers `400` with `{"error":"invalid_grant"}` | the stored User is deleted, the address becomes `/sign-in`, and the Sign-in Page shows "Your session ended. Sign in again." |
| Cognito can't be reached | the same, but the renewal request fails with a network error | the same result |

### Rule 8: The avatar shows the signed-in User

Why: The person sees which account is signed in (`design/DESIGN.md`). A Google name can be missing, an email can't.

| Scenario | Given | Then |
| --- | --- | --- |
| A name | name `Ana Lima`, email `ana@example.com` **(Illustration)** | the avatar shows `A`. Its accessible name is "Signed in as Ana Lima", and its tooltip is "Ana Lima · ana@example.com" |
| A lowercase name | name `bob stone`, email `bob@example.com` | the avatar shows `B` (uppercase). The tooltip shows the name as it is: "bob stone · bob@example.com" |
| No name | no name in the token; email `cara@example.com` | the avatar shows `C`, the first letter of the email. Its accessible name is "Signed in as cara@example.com", and its tooltip is "cara@example.com" |

### Rule 9: "Sign out" ends the session

Why: The next person on the computer can't use the session. Cognito's side is verified another way.

| Scenario | Given | Then |
| --- | --- | --- |
| Sign out | a signed-in User on `/`; the person clicks "Sign out" | a `POST` goes to `https://auth.todos-staging.msemko.com/oauth2/revoke` with the refresh token. The stored User is deleted. The browser goes to `/logout` with the client ID and `logout_uri=http://localhost:9000/sign-in`. After the return, the Sign-in Page shows, with no error text |
| The revoke request fails | the same, but the revoke request fails with a network error | the rest happens anyway: the stored User is deleted, and the browser goes to `/logout` and back to the Sign-in Page |
| After signing out | the person opens `/` again | the Sign-in Page shows, as in rule 1 |

### Rule 10: Every todos request without a valid access token gets `401`

Why: Invariant 1 and the outcome. API Gateway's side is verified another way. Rule 16 covers the dev server.

### Rule 11: A User sees and changes only their own Todos

Why: The outcome.

| Scenario | Given | Then |
| --- | --- | --- |
| List | Ana sends `GET /api/todos` | the response holds only Ana's Todos, not `todo-b1` |
| Create | Ana creates "Call mom" | the new Todo has `owner_id` `sub-ana`. Bob's list doesn't show it |
| Complete another User's Todo | Ana sends `PATCH /api/todos/todo-b1` | `404` with the outcome `not_found`, as for a Todo that doesn't exist. `todo-b1` doesn't change |
| Delete another User's Todo | Ana sends `DELETE /api/todos/todo-b1` | `204`, as for a Todo that doesn't exist today (`api/src/resources/todos/route-handlers/delete-todo.ts`). `todo-b1` still exists in Bob's list |
| Clear Completed | Ana and Bob each have one completed Todo; Ana clears the completed Todos | only Ana's completed Todo is gone |

### Rule 12: A new User starts with an empty list

Why: The Demo Todos never belong to a new User.

| Scenario | Given | Then |
| --- | --- | --- |
| First sign-in | a User with no Todos | the to-do screen shows "Nothing to do. Add a todo above." (the existing empty text in `frontend/src/pages/Home/Home.tsx`) |

### Rule 13: A `401` from the API ends the session

Why: The token is no longer valid.

| Scenario | Given | Then |
| --- | --- | --- |
| Loading the list | a signed-in User; `GET /api/todos` answers `401` | the stored User is deleted, the address becomes `/sign-in`, and the Sign-in Page shows "Your session ended. Sign in again." |
| A change | a signed-in User on `/`; the person creates "Call mom", and `POST /api/todos` answers `401` | the same. No pop-up message shows |

### Rule 14 and 15: The Privacy Policy Page and its links

Why: Google and visitors reach the policy without an account. The developer changed the footer link for a signed-in User to "Back to todos" (questions-round-06.md, Q13).

| Scenario | Given | Then |
| --- | --- | --- |
| Signed out | no stored User; the person opens `/privacy` | the Privacy Policy Page shows the short policy. The address stays `/privacy` |
| Signed in | a signed-in User opens `/privacy` | the same |
| The footer link | the Sign-in Page; the person clicks "Privacy Policy" in "Read our Privacy Policy." | the address becomes `/privacy` |
| Back, signed out | the Privacy Policy Page, no stored User | the footer link reads "Back to sign in". A click on it goes to `/sign-in` |
| Back, signed in | the Privacy Policy Page, a signed-in User | the footer link reads "Back to todos". A click on it goes to `/`, and the to-do screen shows |

### Rule 16: The dev server reads the token

Why: The React front end's refresh code runs locally. The `401` body matches API Gateway's.

| Scenario | Given | Then |
| --- | --- | --- |
| A valid token | `Authorization: Bearer <a token with sub 7c1e9a52-… and exp 30 minutes from now>` | `200`, with the Todos whose `owner_id` is `7c1e9a52-…` |
| No header | no `Authorization` header | `401` with `{"message":"Unauthorized"}`. The handler doesn't run |
| Expired | a token whose `exp` was 1 minute ago | `401` with `{"message":"Unauthorized"}` |
| Not a token | `Authorization: Bearer abc` | `401` with `{"message":"Unauthorized"}` |

### Rule 17: The e2e setting

Why: The e2e tests stay local. The setting's name (`DEV_AUTH` here) is an illustration: the spec chooses it.

| Scenario | Given | Then |
| --- | --- | --- |
| With a token | `DEV_AUTH=e2e`; `Authorization: Bearer e2e-token` | the request acts as `e2e-user` |
| No token | `DEV_AUTH=e2e`; no `Authorization` header | the request acts as `e2e-user`. The readiness check and the fixture in `e2e/fixtures.ts` work with no token |
| An unknown value | `DEV_AUTH=yes` | the dev server stops at start with an error that names the setting and its one allowed value, as `DATABASE` does today (`api/dev/dev-database.ts`) |

### Rule 18: The Seed's Owner

Why: The developer sees the Demo Todos after a reset. The e2e config sets `SEED_OWNER_ID: "e2e-user"` (questions-round-06.md, Q1).

| Scenario | Given | Then |
| --- | --- | --- |
| Reset with the setting | `SEED_OWNER_ID=7c1e9a52-…` in the root `.env`; `pnpm db:reset` | the local table holds the six Demo Todos, each with `owner_id` `7c1e9a52-…` |
| Reset without the setting | no `SEED_OWNER_ID`; `pnpm db:reset` | the command stops with "SEED_OWNER_ID must be set in the root .env (see .env.example)". It stops before it deletes the table, so the table doesn't change |
| An empty value | `SEED_OWNER_ID=` | the same as without the setting |
| Seed Staging without the setting | no `SEED_OWNER_ID`; `pnpm seed:staging` | the same message, before the warning and the yes. Staging's table doesn't change |
| Seed Staging keeps other Users' Todos | Staging holds 3 Todos of `sub-bob`, 2 of `"demo-owner"` and 4 of `SEED_OWNER_ID=7c1e9a52-…`; `pnpm seed:staging`, and the developer answers yes | the 2 Demo Owner's Todos and the 4 old Todos of `7c1e9a52-…` are gone. The six Demo Todos are written under `7c1e9a52-…`. Bob's 3 Todos stay |

### Rule 19: Staging's `noindex` header and no password

Why: The sign-in protects Staging, and search engines stay out. The deployed headers are verified another way.

| Scenario | Given | Then |
| --- | --- | --- |
| The function | Staging's viewer response function gets a response with status `200` and the header `content-type: text/html` | the response keeps its status and its headers, and gets `x-robots-tag: noindex` |

### Rule 20: WAF blocks a flooding IP address

Why: A flood from one address costs nothing. Verified another way.

### Rule 21 to 24: The email forwarder

Why: The privacy policy's address works. A message to `admin@todos.msemko.com` arrives in the developer's Gmail, from `"<sender's name> via TODO" <admin@todos.msemko.com>`, with the original sender as Reply-To. A failed spam or virus verdict stops the forwarding. Mail to any other address at `todos.msemko.com` is refused. The bucket deletes each message after 30 days. Verified another way, plus vitest tests of the function with sample SES events.

## Verified Another Way

Each check runs after a deploy to Staging, or locally where it says so (questions-round-06.md, Q18).

- **Rule 2, the real sign-in:** sign in with Google on Staging and locally. The to-do screen shows the developer's list. Verified by a manual check, because Google blocks automated browsers.
- **Rule 6, the renewal:** leave the to-do screen open for 65 minutes, then create a Todo. The Todo saves with no sign-in. Verified by a manual check, because the e2e tests use a fake token.
- **Rule 9, Cognito's side of "Sign out":** after "Sign out", click "Continue with Google". Google asks which account to use, because Cognito's session ended. Verified by a manual check on Staging.
- **Rule 10, API Gateway's `401`:** `curl -i https://todos-staging.msemko.com/api/todos` with no token answers `401`. Verified by a manual check, because API Gateway runs only in AWS.
- **Rule 19, the headers:** `curl -I https://todos-staging.msemko.com/` shows `x-robots-tag: noindex` and no password prompt. The same command on `https://todos.msemko.com/` shows no `x-robots-tag`. Verified by a manual check after the deploy.
- **Rule 20, the WAF limit:** in the AWS console, the web ACL shows the rate rule with the limit 300 and the window of 5 minutes. The plan shows "Free" on both distributions. Verified by a manual check, because a test flood would cost money and lock out the developer's address.
- **Rules 21 to 24, the email forwarder:** a message from another address to `admin@todos.msemko.com` arrives in Gmail, from `"<name> via TODO"`, and "Reply" answers the sender. A message to `test@todos.msemko.com` bounces. The bucket shows the 30-day lifecycle rule. Verified by a manual check, because SES receives mail only in AWS.

## Guarantees

- **Lambda never runs a todos request without a `sub`.** Ensured by: API Gateway's JWT authorizer on every todos route, and locally the dev server's `401` (rule 16) or `e2e-user` (rule 17). If broken: trusted, no handling. (questions-round-06.md, Q19)

## Builder's Discretion

Source: questions-round-07.md, Q4. The developer kept every value.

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
- **The first-time setup:** the spec gives a numbered checklist for the manual steps, in order: the two Google Cloud projects and their OAuth clients, the two Google secrets in Parameter Store, the `forward_to_email` value, the SES address verification, the Production Google project's publishing, and `SEED_OWNER_ID` in the root `.env`.

Everything else, the builder decides alone.

## Rulings during implementation

- **`pnpm dev:offline` on every OS (ticket 04):** the script sets its variables with `cross-env` 10.1.0, a root dev dependency. Reason: `cmd.exe` and PowerShell on native Windows don't understand the POSIX form `VAR=value command`. The developer approved the package.
- **An e2e failure that comes back (ticket 04):** the fix round runs the full e2e suite several times, and finds the cause.
- **The bundle-size warning (ticket 04):** `chunkSizeWarningLimit` goes from 700 to 800. Reason: the main chunk is 736 kB, and the app's own code is only 13.5 kB of it. The libraries are a fixed cost, so lazy loading by route would barely help.
- **Which e2e tests a builder runs (ticket 05):** only the specs that the change can affect. The full suite runs once only when the ticket changes shared code (the providers, the routes, the auth module), or when an e2e failure comes back. Reason: a full run is slow, and a change to one spec file can't break the other specs.
- **A one-off e2e failure with no known cause (ticket 08):** the failure goes to `docs/planning/observations.md`, and the ticket closes. Reason: `privacy-policy.spec.ts` timed out once, then passed in 3 full runs. The developer kept ruling 04 as it is.
- **E2e runs and flaky tests (after ticket 09):** a builder runs only its own e2e specs, plus the specs of the files that it changes, never the full suite. A flaky test reruns alone, once, and a pass on the rerun counts as a pass. Reason: the full runs and the suite reruns for two flakes made ticket 08 take about 50 minutes. The full suite belongs to CI. This decision replaces the ticket 04, 05 and 08 decisions on e2e runs.
- **Ticket 09's Staging checks (ticket 09):** ticket 09 closes, and ticket 10 carries the Staging checks of rules 2, 9 and 10 through `https://todos-staging.msemko.com`. Reason: the checks need ticket 10 to remove the Staging Password, and ticket 10 needs ticket 09.
- **The `noindex` header on errors (ticket 10):** Staging's `x-robots-tag: noindex` covers only responses with a status below 400. Reason: CloudFront doesn't run viewer response functions when the origin returns a status of 400 or higher, and search engines don't index error responses. A response headers policy would break the Free plan limits of ADR 0016.
- **The Free plan refusal (ticket 11):** AWS refused the Free plan for Staging's distribution with no reason. The feature drops the web ACL and the subscription, as the spec's refusal rule says. Reason: a web ACL without the plan costs about 6 USD a month for each distribution. The developer opens an AWS Support case. A follow-up feature adds the plan back once the cause is fixed, and may add a budget kill switch that disables the distribution.
- **The SES identity for the forwarding address (ticket 12):** the identity stays outside Terraform. Reason: the address was already a verified SES identity in the account, created outside this repo, and a `terraform destroy` of the account configuration must not delete an identity that another project may use.
