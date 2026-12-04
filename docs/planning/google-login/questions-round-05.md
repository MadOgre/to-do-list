# Round 5 questions: prior art and the rules

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

The design tree is complete. Round 1 accepted the prior art question and the scenarios round. This round asks both. Round 6 then gives the examples for each rule.

❓ **Q1** - **Prior art**: Should each new part copy the existing code in this table, within the limits in the last column?

"First of its kind" means that the project has no code of that kind yet.

| New part | Closest existing code | What to copy | What not to copy |
| --- | --- | --- | --- |
| Sign-in Page and Privacy Policy Page (`frontend/src/pages/SignIn/`, `frontend/src/pages/Privacy/`) | `frontend/src/pages/NotFound/`, the most recent Page. It uses the shared `PageLayout` (`frontend/src/components/PageLayout/`) | the folder shape (`<Name>.tsx`, `<Name>.module.scss`), the export from `frontend/src/pages/index.ts`, `PageLayout` for the background and header, the route entry in `frontend/src/routes.tsx` | NotFound's text and its link back to `/` |
| The callback page (`/auth/callback`) and the guard that sends a signed-out person to the Sign-in Page | First of its kind | `react-oidc-context`'s documented pattern: `<AuthProvider>` handles the callback, and `useAuth()` gives the state | a hand-written token exchange |
| `<AuthProvider>` | The provider nesting in `frontend/src/main.tsx` (`MantineProvider`, `ModalsProvider`, `QueryClientProvider`) | one more provider in the same nesting, with its settings from `import.meta.env`, as `VITE_API_BASE_URL` in `frontend/src/api/api-client.ts` | — |
| The `Authorization` header on API requests | `apiClient` in `frontend/src/api/api-client.ts` | the one shared axios instance | — (the interceptor is the first of its kind) |
| The `401` handling in the React front end | The `MutationCache` in `frontend/src/query-client.ts`, and the texts in `frontend/src/api/error-text.ts` | the one central place for API errors | the pop-up message: round 6 settles what a `401` shows |
| The header's avatar and "Sign out" button | `ThemeToggle` (`frontend/src/components/ThemeToggle/`), the existing header control | the component folder shape, the export from `frontend/src/components/index.ts`, the placement in `PageLayout`'s header | the theme logic |
| Reading the Owner from the token in the Route Handlers | `readJsonBody` in `api/src/route-handler-tools/json-body.ts` | a small tool function in `api/src/route-handler-tools/` that takes the `event` | — |
| The dev server's token read and the e2e setting | `toEvent` in `api/dev/server.ts`, and the `DATABASE` check in `api/dev/dev-database.ts` | the claims go into the event that `toEvent` builds. The e2e setting is checked as `DATABASE` is: an unknown value is an error | — |
| The signed-in User in the e2e tests | The automatic fixture in `e2e/fixtures.ts` | the fixture style, so that every test gets the User | — |
| The Seed's Owner | `api/dev/seeds/todos.ts` and `api/dev/seed-staging.ts` | the existing Seed data and scripts. `SEED_OWNER_ID` comes from the root `.env`, as `DATABASE` does | — |
| Cognito: the user pool, the app client and the Google identity provider | First of its kind | the module layout of `infra/modules/app/`: one new file, such as `cognito.tf` | — |
| Cognito's custom domain | `infra/modules/app/domain.tf`: the ACM certificate, its validation record and the alias record | the same three resources for `auth.<domain>` | the site's distribution settings |
| The JWT authorizer | `aws_apigatewayv2_route.api` in `infra/modules/app/main.tf` | the routes stay generated from `api/routes.json`. Each route gets the authorizer | — |
| The viewer response function on Staging | `aws_cloudfront_function.viewer_request` in `infra/modules/app/site.tf`, `cloudfront-site-gate.js`, and its test `infra/tests/cloudfront-site-gate.test.ts` | the same resource shape, a plain `.js` file, and a vitest test of the function | the password check and the KeyValueStore |
| The WAF web ACL and the plan subscription | First of its kind | one new file in `infra/modules/app/`, such as `waf.tf` | — |
| The email forwarder's Terraform (SES, the S3 bucket, the receipt rule, the function) | `infra/account/main.tf` for the place, and `aws_lambda_function.api` with its role and `data.archive_file.api` in `infra/modules/app/main.tf` for the function | the account-level place (ADR 0011), the function's resource shape, its role and its log group with 14 days of retention | the API's routes and its table access |
| The email forwarder's code | `infra/modules/app/cloudfront-site-gate.js` and its test in `infra/tests/` | a plain `.mjs` file that Terraform zips with `archive_file`, with no build step. Its vitest test goes in `infra/tests/`. The AWS SDK comes from the Lambda runtime | the API's esbuild bundle (`api/package.json`) |
| The new services in the deploy roles' policy | `local.deploy_policy` in `infra/account/main.tf` | one more entry for each service: `cognito-idp`, `ssm`, `wafv2`, `pricingplanmanager` | — |
| The ADR that replaces ADR 0004 | `docs/adr/0004-staging-password-in-cloudfront-keyvaluestore.md` | the ADR format. ADR 0004 gets a line that names its replacement | — |

➡️ Yes, copy as the table says.

**Answer:**
A

---

❓ **Q2** - **Rules**: These are the behaviors that the design makes true. Is each rule right, and is any rule missing?

**Signing in**

1. A person who isn't signed in and opens the to-do screen (`/`) sees the Sign-in Page. Why: the to-do screen needs an Owner.
2. "Continue with Google" sends the browser to Cognito with Google as the identity provider. After Google, the person comes back to the to-do screen, signed in. Why: one click, with no Cognito page in between.
3. A signed-in person who opens the Sign-in Page goes to the to-do screen. Why: nothing to do there.
4. If the sign-in fails, or the person cancels it at Google, the Sign-in Page shows an error message. Why: the person knows that the sign-in didn't work, and can try again.
5. A reload or a new tab keeps the person signed in, until the refresh token expires after 30 days. Why: scope item 6.
6. The access token renews before it expires, with nothing on the screen. Why: an hour-long session never breaks.
7. If the renewal fails, for example because the refresh token expired, the person sees the Sign-in Page. Why: the stored tokens are useless.

**The header and signing out**

8. The signed-in header shows an avatar with the first letter of the User's name. Its accessible name is "Signed in as <name>", and its tooltip is "<name> · <email>". Why: the person sees which account is signed in (`design/DESIGN.md`).
9. "Sign out" revokes the refresh token, ends Cognito's session, deletes the stored tokens, and shows the Sign-in Page. Why: the next person on the computer can't use the session.

**The API**

10. Every todos request without a valid access token gets `401`. Why: invariant 1, and the outcome.
11. A User reads and changes only the Todos whose `owner_id` equals the User's `sub`. To the API, another User's Todo doesn't exist. Why: the outcome.
12. A User who signs in for the first time sees an empty list. Why: the Demo Todos belong to the Demo Owner.
13. If the API answers `401` to a signed-in person, the React front end deletes the stored tokens and shows the Sign-in Page. Why: the token is no longer valid, and a renewal already failed or wasn't possible.

**The Privacy Policy Page**

14. `/privacy` shows the short privacy policy to everyone, signed in or not. Why: Google and visitors must reach it without an account.
15. The Sign-in Page's footer links to `/privacy` with "Read our Privacy Policy.". The Privacy Policy Page's "Back to sign in" link goes to the Sign-in Page. Why: the design.

**Local development and the e2e tests**

16. Without the e2e setting, the dev server reads `sub` from the token, and answers `401` to a missing or expired token. Why: the React front end's refresh code runs locally.
17. With the e2e setting, the dev server ignores the token and uses the fixed e2e `sub`. Why: the e2e tests stay local.
18. With `SEED_OWNER_ID` in the root `.env`, `pnpm db:reset` and `pnpm seed:staging` write the Demo Todos under that ID. Without it, they write under `"demo-owner"`. Why: the developer sees the Demo Todos after a reset.

**Staging and flood protection**

19. Staging asks for no password, and every Staging response carries `X-Robots-Tag: noindex`. Production responses don't. Why: the sign-in protects Staging, and search engines stay out.
20. WAF answers `403` to an IP address above 300 requests in 5 minutes, on both distributions. Why: a flood from one address costs nothing.

**The email forwarder**

21. A message to `admin@todos.msemko.com` arrives in the developer's Gmail, from `"<sender's name> via TODO" <admin@todos.msemko.com>`, with the original sender as Reply-To. Why: the privacy policy's address works.
22. A message with a failed spam or virus verdict isn't forwarded. Why: the public address gets spam.
23. Mail to any other address at `todos.msemko.com` is refused. Why: only `admin@` is in use, so other addresses would only collect spam.
24. The S3 bucket deletes each stored message after 30 days. Why: the privacy policy promises it.

➡️ Yes, these rules are right and complete.

**Answer:**
Everything is good except rule 18. For rule 18, I feel like seed owner ID should be required, and it should never write under demo owner since demo owner will never be read

---
