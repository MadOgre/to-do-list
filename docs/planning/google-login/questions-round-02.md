# Round 2 questions: the design tree

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

The primer (`cognito-primer.md`) explains the terms. Each question names the step or the item of the primer that it builds on.

A "yes" to a question that names a package also approves the package. Claude still asks you to stop `pnpm dev` before the install.

❓ **Q1** - **Where the API checks the token**: Which part of the system checks the access token on each todos request (primer, step 15, and Part 6, item 5)?

- **A. API Gateway's JWT authorizer, in AWS, and a simple read in the dev server.**
  - **In AWS:** Terraform adds the JWT authorizer to each route. The authorizer is configuration only: the user pool's issuer URL and the client ID. A request with a missing, expired or forged token gets `401` from API Gateway, and never starts Lambda. Lambda reads `sub` from `event.requestContext.authorizer.jwt.claims`.
  - **Locally:** the Express dev server (`api/dev/server.ts`) plays API Gateway's part, and builds the event itself. It reads `sub` from the token's payload and checks the expiry (`exp`), so an expired token gets `401` locally too. It doesn't check the signature, and it needs no package. Both dev servers listen only on `localhost` (`api/dev/server.ts`, `frontend/vite.config.ts`), so only programs on your laptop can send it a token.
  - **Invariant 8 changes:** a refused request never reaches Lambda, so the function's log has no line for it. API Gateway's access log records it, with its `correlation_id` and status `401` (`aws_apigatewayv2_stage.default` in `infra/modules/app/main.tf`).
- **B. Lambda checks the token itself, with AWS's library `aws-jwt-verify` (version 5.2.1).** The router (`api/src/router/router.ts`) runs the same check locally and in AWS. A request with a bad token still starts Lambda, and Lambda answers `401` and logs the Outcome.
- **C. Both:** the authorizer rejects bad requests early, and Lambda checks again.

➡️ A. The check in AWS is configuration, with no code. Bad requests never start Lambda. The dev server needs only a few lines and no package.

**Answer:**
A

---

❓ **Q2** - **The sign-in library in the React front end**: Should the React front end use `react-oidc-context` (version 3.3.1) with `oidc-client-ts` (version 3.5.0)?

`oidc-client-ts` does steps 1, 2, 9, 10, 11 and 17 of the primer: it makes the code verifier and `state`, sends the browser to Cognito, trades the code for tokens, stores the tokens and refreshes them. `react-oidc-context` wraps `oidc-client-ts` for React: an `<AuthProvider>` around the app and a `useAuth()` hook that gives the signed-in User and the access token.

- **A. `react-oidc-context` with `oidc-client-ts`.** Both are small, standard OIDC libraries that work with any OIDC server, Cognito included.
- **B. AWS Amplify (`aws-amplify`).** AWS's own library. It is much larger, it brings its own configuration format, and it covers many AWS services that this project doesn't use.
- **C. No library.** The React front end does PKCE, the token exchange, the storage and the refresh itself. That is more code to write and to test, for a security-sensitive job.

➡️ A.

**Answer:**
A

---

❓ **Q3** - **Where the browser keeps the tokens**: Should the tokens live in `localStorage` (primer, step 11, and Part 6, item 7)?

Round 1, Q2, item 6 says: "A page reload or a new tab doesn't ask the person to sign in again". A new tab can read `localStorage`, but not another tab's `sessionStorage`. So item 6 needs `localStorage`.

The risk: any script that runs on the page can read `localStorage`, so an XSS bug could steal the refresh token. This project loads no third-party scripts, and React escapes every Todo title that it shows.

- **A. `localStorage`.** Item 6 holds.
- **B. `sessionStorage`.** Each new tab sends the browser through Cognito again, and comes back signed in. The person sees a short redirect in each new tab.
- **C. Memory only.** The same redirect happens on each reload too.

➡️ A.

**Answer:**
A

---

❓ **Q4** - **Signing in during local development**: How does `pnpm dev` sign in, when Cognito has no local version (primer, Part 6, item 5)?

- **A. The real sign-in, against Staging's user pool.** Staging's app client also allows the callback URL `http://localhost:9000/auth/callback` (`frontend/vite.config.ts` sets port 9000). You click "Continue with Google", and the full flow runs, as on Staging. Cognito makes the real token. Locally, you are your own Staging User, with your Staging `sub`. The local Todos stay in DynamoDB Local (`DATABASE=local`). Signing in needs a network connection, and Staging's user pool must be deployed before the first local sign-in. The refresh token then keeps you signed in for 30 days.
- **B. The button bypass, only in local development.** The Sign-in Page looks the same. In dev mode, "Continue with Google" doesn't go to Cognito: it stores a fake dev User (a name, an email and a fixed string such as `"dev-token"` as the token) and opens the to-do screen. "Log out" deletes the fake User and skips Cognito. The dev server, in its dev bypass mode, ignores the token and uses a fixed dev `sub`. The React front end keeps the real and the dev version behind one small module (`signIn()`, `signOut()`, `getAccessToken()`), and Vite leaves the dev version out of the production build. No network and no user pool are needed. The real redirects, the callback page and the token refresh run only on Staging.
- **C. A third user pool, only for local development.** The same as A, with one more user pool, one more app client and one more Google setup.

➡️ A. A broken refresh or redirect shows up on your laptop within a day, not on Staging after a deploy. The React front end runs one code path everywhere. B is a sound choice too: it trades that early discovery for no setup and no network.

**Answer:**
As recommended

---

❓ **Q5** - **Signing in during the e2e tests**: How do the Playwright tests get a signed-in User, when Google blocks automated browsers (primer, Part 6, item 6)?

- **A. An e2e flag in the dev server, and a stored User in the browser.** The e2e config (`e2e/playwright.config.ts`) starts the dev server with one more setting, next to `DATABASE: "local"`. Only the dev server reads that setting, and the deployed site has no dev server. With the setting, the dev server ignores the token, and uses a fixed e2e `sub` for every request. Before each test, Playwright stores a signed-in User in `localStorage`, with a fixed string as the token and an expiry far in the future. The React front end finds that User and starts signed in. The fixture in `e2e/fixtures.ts` and the readiness check keep working with no token. Tests of "Continue with Google" and "Log out" catch the trips to Cognito with `page.route`, as `failures.spec.ts` catches API calls today. The tests stay fully local, as invariant 10 asks, and CI needs no new secrets. If Q4 is B, the tests can click the button bypass in place of the stored User.
- **B. A test user with a password in Staging's user pool.** The tests sign in through Cognito's API. This needs email and password sign-in in the user pool, which round 1 left out of scope, and a network connection to AWS for every test run.
- **C. A fake OIDC server that runs locally during the tests.** The tests then run the real redirects against a fake Cognito. This is the most realistic, and the most work.

The real exchange with Cognito and Google, the token refresh, and the real `401` from API Gateway then have no e2e test. A manual check on Staging covers them.

➡️ A.

**Answer:**
A

---

❓ **Q6** - **Google projects for the two Environments**: Should Staging and Production each get their own Google Cloud project, with its own OAuth client?

Google's publishing status ("Testing" or "In production") belongs to a Google Cloud project, not to one OAuth client (primer, Part 6, item 10).

- **A. Two projects.** The Staging project stays in Testing mode, so only the Google accounts on its test list can sign in to Staging. The Production project is published, so anyone can sign in. Each project has one OAuth client, whose redirect URI is its own Cognito domain.
- **B. One project, published, with one OAuth client for both Cognito domains.** Any Google account can then sign in to Staging's user pool too. The Staging Password still guards the pages.

Round 3 asks how Staging's password and the access token share the `Authorization` header. That answer depends on this one.

➡️ A.

**Answer:**
A and I am seriously considering dropping the staging password and all logic associated with it (possibly including the enditre cloudfront gate function)

---

❓ **Q7** - **Where the Google client secret lives**: Cognito needs the Google client secret (primer, step 6). Terraform writes it into the Cognito resource, and so into the Terraform state, whatever the source. Where does Terraform read it from?

- **A. AWS Systems Manager Parameter Store.** You put the secret in by hand, once per Environment, as a `SecureString` parameter, with the AWS CLI. Terraform reads the parameter with a data source. The secret then lives in AWS only: not in git, not in GitHub. A standard parameter costs nothing. The CI deploy roles need permission to read the parameter (`local.deploy_policy` in `infra/account/main.tf`).
- **B. A GitHub Actions secret for CI, and an environment variable on your laptop.** Two copies that you must keep the same.
- **C. Terraform doesn't manage the Google settings.** You enter them by hand in the Cognito console. A rebuild of the user pool then needs the manual step again.

➡️ A. It follows ADR 0004's approach: the secret goes into AWS by hand, and stays out of git.

**Answer:**
A

---

❓ **Q8** - **Cognito's domain**: Should each user pool use a free Cognito prefix domain for now, such as `tdl-prod.auth.us-east-1.amazoncognito.com` (primer, "Before the first click", record 2)?

📏 **Scope:** Option B adds a certificate, a DNS record and a Cognito custom domain for each Environment.
   **Now:** the person sees `auth.todos.msemko.com` in the browser's address bar during the sign-in. Possibly also on Google's screen, until the brand is verified. It costs nothing, but each Environment gets three more Terraform resources, and a certificate wait in each deploy that creates them.
   **Follow-up:** the sign-in works the same way. To change later, you add the domain, then update the callback in Google's OAuth client and in the React front end's config. Users keep their `sub`, because the user pool stays.

- **A. The prefix domain now, and defer the custom domain to a follow-up.**
- **B. A custom domain now:** `auth.todos.msemko.com` and `auth.todos-staging.msemko.com`.

➡️ A.

**Answer:**
B

---

❓ **Q9** - **What "Log out" does**: Should "Log out" do all three levels of sign-out (primer, step 20)?

1. Delete the tokens from `localStorage`.
2. Revoke the refresh token at Cognito, so a copied refresh token stops working.
3. Send the browser to Cognito's `/logout`, which ends Cognito's session, and comes back to the Sign-in Page.

The library does all three with a few lines. None of them signs the person out of Google.

- **A. All three.**
- **B. Only level 1.** The person can come back without Google's screen, as long as Cognito's session lasts.

➡️ A.

**Answer:**
A

---

❓ **Q10** - **The Demo Owner's Todos in AWS**: Should the Todos with `owner_id = "demo-owner"` stay in the Staging and Production tables, unseen (primer, Part 6, item 9)?

- **A. Leave them.** No code and no step. Nobody sees them. You can delete them by hand at any time.
- **B. Delete them by hand after the first deploy,** from a checklist.
- **C. Move them to your own User after your first sign-in,** with a one-time script.

A later round decides what the local Seed and `pnpm seed:staging` write, once local sign-in is settled (Q4).

➡️ A.

**Answer:**
A

---

❓ **Q11** - **The throttling**: Round 1 kept every invariant except one: "After the logins are in place, we can remove the throttling." When should the throttling go (`throttling_rate_limit = 10`, `throttling_burst_limit = 20` in `aws_apigatewayv2_stage.default`, `infra/modules/app/main.tf`)?

The throttling also protects invariant 11, the monthly budget of 10 USD. With Q1's option A, a request without a valid token stops at API Gateway, and never starts Lambda. Requests with a valid token still start Lambda, and a flood of those costs money. The throttling caps that cost.

📏 **Scope:** Option B changes a limit that both Environments share.
   **Now:** more real users can use the API at the same time. A flood of requests has no cap.
   **Follow-up:** you can choose new limits from real traffic, and decide on Q1 with the cost in mind. The change is two lines of Terraform.

- **A. Keep the throttling in this feature, and remove or raise it in a follow-up.**
- **B. Remove it in this feature.**
- **C. Raise it in this feature, to values that you name.**

➡️ A.

**Answer:**
C, Suggest a reasonable limit to keep my costs under $10, but taking into account production use

---

❓ **Q12** - **The privacy policy's text**: Should the Privacy Policy Page show the short policy from the chat, plus the five GDPR sections ("Who I am", "Why I may use your data", "Transfers outside the EU", "How long I keep it", "Your rights")?

The proposed text is in `privacy-policy.md` in this folder. The Privacy Policy Page uses only the short policy: every section of that file except the ones marked "Option A only".

The text needs your name and an email address that you read. Write both in your answer if you accept. Both appear on a public web page, and in the git repository.

- **A. The short policy plus the GDPR sections.**
- **B. Only the short policy.**

➡️ A.

**Answer:**
B. As am email I would provide admin@todos.msemko.com This email doesn't currently exist. I would want to set it up as an SES email forwarder in terraform. This email should forward to my real email at msemko@gmail.com

---

❓ **Q13** - **The Privacy Policy Page's design**: Should Claude add two artboards to your "Google Login" canvas, "Privacy policy" and "Privacy policy · Mobile", for you to review before the spec?

The page would copy the Sign-in Page: the same background, header (wordmark and theme toggle), column and card, with the policy text in the card. Its address is `/privacy`. It is public: a person doesn't need to sign in to read it.

- **A. Claude designs the two artboards, and you review them.**
- **B. No design. The builder copies the Sign-in Page's look.**
- **C. You design the page yourself.**

➡️ A.

**Answer:**
A

---

❓ **Q14** - **The footer text on the Sign-in Page**: The design's footer says "By continuing you agree to the Terms and Privacy Policy." Round 1 removes the "Terms" link. Should the footer say "Read our Privacy Policy.", with "Privacy Policy" as the link to `/privacy`?

- **A. "Read our Privacy Policy."**
- **B. "By continuing you agree to the Privacy Policy."**
- **C. Other text, which you write in your answer.**

➡️ A.

**Answer:**
A

---

❓ **Q15** - **Sign in, log in, and the Page's name**: The design says "Sign in" on the card and "Log out" in the header. The glossary has no term for either. Should the project use one pair of words everywhere?

- **Glossary terms:** **Sign In** and **Sign Out**, with "log in", "login" and "log out" under _Avoid_.
- **The new Page's name in code and docs:** the **Sign-in Page** (`frontend/src/pages/SignIn/`), not the "Login Page".
- **The header button's text:** "Sign out", in place of the design's "Log out", so that the screen uses the same pair as the card.

- **A. All three.**
- **B. The glossary terms and the Page name, but the button keeps "Log out".**
- **C. Use "log in" and "log out" everywhere, and change the card's title to "Log in".**

➡️ A.

**Answer:**
A

---
