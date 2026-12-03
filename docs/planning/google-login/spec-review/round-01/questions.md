# Spec review round 1 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

❓ **Q1** - **Does reviewer A's paraphrase match what you intend to build?**: Reviewer A read only the spec, with the Then cells hidden. This is its paraphrase:

> - **Infra.** Terraform adds a Cognito user pool, app client and custom domain per Environment, with Google as the only provider. An API Gateway JWT authorizer guards the five todos routes. Lambda reads `sub` from the authorizer claims and uses it as the owner ID, in place of `DEMO_OWNER_ID`.
> - **Dev server.** Locally, the Express dev server decodes the bearer token and checks `exp`, with no signature check. A setting that only `api/dev/` reads makes it use `e2e-user` for every request.
> - **Front end.** `react-oidc-context` and `oidc-client-ts` run the sign-in. The User is stored in `localStorage`. New pages: `/sign-in`, `/auth/callback` and `/privacy`. The Home header gets an avatar and a "Sign out" button.
> - **Sign-out.** It clears the query cache, deletes the tokens, revokes the refresh token and goes to Cognito `/logout`.
> - **Seed.** `SEED_OWNER_ID` becomes required for `db:reset` and `seed:staging`.
> - **Other parts.** Staging loses its password and gets an `X-Robots-Tag: noindex` viewer-response function. WAF rate rules and the CloudFront Free plan. An SES email forwarder. The deploy-role policy changes.

A. Yes, it matches.
B. No. Write what differs.

➡️ A. Reviewer B's paraphrase says the same things.

**Answer:**
Yes

---

❓ **Q2** - **What is the e2e setting's name and value?**: Only `api/dev/` reads the setting, and only `e2e/playwright.config.ts` sets it, next to `DATABASE: "local"`. Rule 17 uses `DEV_AUTH=e2e` as an illustration. Both reviewers used `DEV_AUTH=e2e` with no trouble.

A. `DEV_AUTH=e2e`.
B. `AUTH=e2e`.
C. Another name or value. Write it.

➡️ A. `DEV_AUTH` says that only the dev server reads it, as rule 17 shows.

**Answer:**
As Recommended

---

❓ **Q3** - **Which callback and sign-out URLs do the deployed app clients allow?**: `decisions.md` gives only the local URLs for Staging's app client: `http://localhost:9000/auth/callback` and `http://localhost:9000/sign-in`. Terraform needs the deployed URLs for both app clients.

A. Production's app client allows `https://todos.msemko.com/auth/callback` and `https://todos.msemko.com/sign-in`. Staging's app client allows `https://todos-staging.msemko.com/auth/callback` and `https://todos-staging.msemko.com/sign-in`, plus the two local URLs.
B. Other URLs. Write them.

➡️ A. The paths match the local paths, and the hosts are the two sites' domains.

**Answer:**
As recommended

---

❓ **Q4** - **How does the developer fill in `frontend/.env.local` with Staging's values?**: The spec says the gitignored `frontend/.env.local` holds Staging's Cognito values for `pnpm dev`. The first-time setup checklist has no step for it. The client ID exists only after the first `terraform apply` of `infra/envs/staging/`.

A. Add a step to the checklist, after the first Staging deploy: copy `VITE_COGNITO_DOMAIN`, `VITE_COGNITO_CLIENT_ID` and the other values from `terraform output` in `infra/envs/staging/` into `frontend/.env.local`. The committed `frontend/.env` lists the names in a comment, as it does today for `VITE_API_BASE_URL`.
B. A script writes `frontend/.env.local` from the Terraform outputs.
C. Something else. Write it.

➡️ A. A one-time copy needs no new script.

**Answer:**
As recommended

---

❓ **Q5** - **What `sub` do the sample events in `api/dev/sample-events/` carry for `pnpm invoke`?**: After this feature, each Route Handler needs `requestContext.authorizer.jwt.claims.sub`. Today the sample events hold only `requestContext.requestId` (for example `api/dev/sample-events/todos/list-todos.json`). `api/dev/invoke.ts` already loads the root `.env` (`node --env-file=../.env` in `api/package.json`).

A. `api/dev/invoke.ts` puts `SEED_OWNER_ID` from the root `.env` into the event's claims. The JSON files stay without a `sub`. `pnpm invoke` then acts on the Seed's Todos.
B. Each JSON file holds a fixed `sub`, such as `sample-owner`.

➡️ A. The developer sees the Demo Todos that `pnpm db:reset` writes, and the files hold no person's ID.

**Answer:**
As recommended

---

❓ **Q6** - **What does the forwarded message's From show when the sender's address has no display name?**: The rule is `"<original sender's name> via TODO" <admin@todos.msemko.com>` (rules 21 to 24). Many senders have a display name, but some don't, for example `From: ana@example.com`.

A. The sender's address in place of the name: `"ana@example.com via TODO" <admin@todos.msemko.com>`.
B. Only `"via TODO"`: `"via TODO" <admin@todos.msemko.com>`.

➡️ A. Gmail's inbox then still shows who wrote the message. Reply-To has the address anyway.

**Answer:**
as recommended

---

❓ **Q7** - **How does a contributor without Staging access use the app in a browser?**: Raised in chat after Q4. `pnpm dev` signs in against Staging's user pool. The Staging Google project stays in Testing mode, so Google refuses every account that isn't on its test list.

A. Keep the real sign-in only. The contributor docs say: ask to be added to the Staging test list, or use `pnpm test:e2e`.
B. A dev-only sign-in mode in the app code, with a change to ADR 0014.
C. A local fake sign-in server.
E. `pnpm dev:offline` starts `pnpm dev` with `DEV_AUTH=e2e` and fake Cognito values. A console snippet in the docs writes a fake stored User to `localStorage`. No app code, and no change to ADR 0014.

➡️ A. It costs one paragraph.

**Answer:**
E (decided in chat)

---
