# Round 8 questions: the shared understanding

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

The design tree is complete. This last round checks the whole picture, and chooses which decisions get an ADR.

❓ **Q1** - **The shared-understanding summary**: Is this summary right?

**The outcome.** A person opens the to-do list website, signs in with their Google account on the new Sign-in Page, and then sees and changes only their own Todos. The API refuses every todos request without a valid sign-in.

**The sign-in.** Each Environment gets a Cognito user pool with Google as its only identity provider, an app client, and a custom domain: `auth.todos-staging.msemko.com` and `auth.todos.msemko.com`. The React front end signs in with `oidc-client-ts` and `react-oidc-context`, keeps the tokens in `localStorage`, renews the access token every hour, and signs out in three steps: revoke, Cognito's `/logout`, and delete the stored User. The new Pages are the Sign-in Page (`/sign-in`) and the Privacy Policy Page (`/privacy`), from the "Google Login" design canvas. The Home Page's header gets the avatar and "Sign out". The Staging Google project stays in Testing mode, and the Production project is published.

**The API and the data.** API Gateway's JWT authorizer checks the token on every todos route, so a bad request never starts Lambda. Each Route Handler uses the token's `sub` as the Owner. The Todos that exist today stay under `"demo-owner"`, unseen. The Seed writes the Demo Todos under the required `SEED_OWNER_ID`.

**Local development and the tests.** Locally, the developer signs in for real against Staging's user pool. The dev server reads `sub` from the token and checks its expiry. The e2e tests use a dev server setting and a stored fake User, so they stay fully local.

**Staging, costs and email.** The Staging Password goes, and Staging answers with `X-Robots-Tag: noindex`. Both distributions move to the CloudFront Free flat-rate plan, with a WAF rule that blocks an IP address above 300 requests in 5 minutes. The throttling stays at rate 10 and burst 20. If AWS refuses the plan, the sign-in ships without it. `admin@todos.msemko.com` forwards to the developer's Gmail through SES, and the privacy policy names that address.

**Deferred.** "Send as `admin@todos.msemko.com`", and a listener that signs out other tabs at once.

**Invariants.** The five todos Routes keep their shapes, plus `401`. Version conflicts, the pop-up messages, the Home Page's layout and the theme toggle stay. Production stays open to everyone. The e2e tests stay on DynamoDB Local. The 10 USD budget, the 14-day log retention, and the Production table's protections stay.

➡️ Yes, this is right.

**Answer:**
That is mostly right. At the end of this work, there should be a cleanup that destroys demo owner to-dos that exist in staging or local. Also, to better my understanding, I would like a document written out in the feature folder that talks about how E2E bypasses Cognito verification. I want it to be written out in a way that I understand, with the previous method we used, in recent instructions, and how I'd like to learn. Basically, I'd like to know how E2E setting propagates through the app and how E2E tests are able to run without running Cognito, every step. 

---

❓ **Q2** - **The ADR candidates**: Which of these decisions should get an ADR?

An ADR is worth writing for a decision that is hard to reverse, surprising without context, and the result of a real trade-off. The next ADR number is 0013.

1. **Staging drops the Staging Password. The sign-in and Google's test list keep strangers out.** This replaces ADR 0004. Undoing this would bring back the KeyValueStore, which the Free flat-rate plan doesn't support, and the conflict over the `Authorization` header.
2. **API Gateway's JWT authorizer checks every token. Lambda has no token code, and the dev server only reads the token.** Undoing this would move the check into Lambda with a new package, and refused requests would start Lambda and cost money.
3. **The React front end keeps the tokens in `localStorage`, with no server of its own.** Undoing this would need a "backend for frontend": a server that runs the sign-in and gives the browser only a cookie.
4. **The Owner is the Cognito `sub`, so the user pool holds the key to every Todo.** Undoing this would mean moving every Todo to new owner IDs. Deleting a user pool loses every Owner, which is why Production's user pool has deletion protection.
5. **Local development signs in for real against Staging's user pool, with no dev user pool and no bypass in the app's code.** Undoing this would add a third user pool, or bypass code in the React front end.
6. **The distributions use the CloudFront Free flat-rate plan with a WAF rate rule.** The plan forbids custom cache policies, custom response headers policies and KeyValueStore, and it blocks deleting a distribution while it covers it. Undoing this would bring back per-request costs with no limit.
7. **The email forwarder lives in `infra/account/`, because one account and region have only one active SES receipt rule set.** Undoing this would move or delete the receipt rule set, which every Environment shares.

- **A. Write 1, 2, 4 and 6.** Each changes how the project works for every later feature, and each is hard to undo.
- **B. Write all seven.**
- **C. Another set, which you list in your answer.**

➡️ A. Numbers 3, 5 and 7 are already clear from `decisions.md` and the code, and they are easier to change.

**Answer:**
As recommended

---

❓ **Q3** - **The confirmation**: Is this the shared understanding?

After your yes, Claude writes the ADRs that you chose, runs the plain-English check on `decisions.md` and the new ADRs, and names the next step.

➡️ Yes.

**Answer:**
Yes

---
