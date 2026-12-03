# Round 7 questions: builder's discretion and the gaps

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

❓ **Q1** - **How the React front end gets Cognito's settings**: Should the deploy build the React front end after `terraform apply`, with Cognito's settings from the Terraform outputs as Vite variables?

**The gap.** The React front end needs three values from Cognito: its domain, such as `https://auth.todos-staging.msemko.com`, the app client's client ID, and the callback URL. Terraform creates the app client, so the client ID exists only after `terraform apply`.

**Today's deploy order** (`package.json`): `pnpm deploy:staging` runs `pnpm build`, then `terraform apply`, then `bin/upload-frontend.sh staging`. The React front end is built before Terraform runs. Vite writes `import.meta.env` values into the built files at build time. The only value today is `VITE_API_BASE_URL=/api` (`frontend/.env`).

`bin/upload-frontend.sh` already reads Terraform outputs (`site_bucket_name`, `site_distribution_id`), and already writes one generated file, `version.json`, into `frontend/dist/`.

- **A. Build-time Vite variables.** The deploy builds the API, runs `terraform apply`, then builds the React front end with `VITE_COGNITO_DOMAIN` and `VITE_COGNITO_CLIENT_ID` from the Terraform outputs. Locally, `frontend/.env.local` (gitignored) holds Staging's two values. The e2e config passes its own values in the `webServer` `env` block, because Vite gives existing environment variables priority over `.env` files. The client ID and the domain are not secrets: every visitor's browser sees them.
- **B. A runtime file.** `bin/upload-frontend.sh` writes `auth-config.json` from the Terraform outputs, next to `version.json`. The React front end fetches the file before it renders `<AuthProvider>`. Locally, a gitignored `frontend/public/auth-config.json` holds Staging's values. The deploy order stays as it is, but every page load waits for one more request.

➡️ A. It keeps one mechanism, `import.meta.env`, that the project already uses, and adds no request to each page load.

**Answer:**
A

---

❓ **Q2** - **The query cache after "Sign out"**: Should "Sign out" clear TanStack Query's cache?

TanStack Query keeps the last list of Todos in memory (`frontend/src/query-client.ts`). If one person signs out and another person signs in on the same tab, the first person's list can show for a moment before the new list loads.

- **A. "Sign out" clears the whole query cache, before the browser goes to Cognito.**
- **B. Keep the cache.** A full page load at the callback usually empties it anyway.

➡️ A. Clearing the cache makes sure that one person's Todos never show for another person.

**Answer:**
A

---

❓ **Q3** - **Other open tabs after "Sign out"**: Should another open tab keep working until it reloads or its access token expires?

**How it works.** Tab 1 and tab 2 show the to-do screen. You click "Sign out" in tab 1. Tab 1 revokes the refresh token and deletes the stored User from `localStorage`. Tab 2 still holds the access token in memory. API Gateway's JWT authorizer checks only the signature, the issuer, the audience and the expiry, not a revocation. So tab 2's requests keep working, for at most 1 hour. When tab 2 reloads, it finds no stored User and shows the Sign-in Page. When its access token expires, its renewal fails, and rule 7 applies.

- **A. Accept this.** Tab 2 keeps working until it reloads, or for at most 1 hour.
- **B. Tab 2 reacts at once.** It watches `localStorage` for the deleted User (the browser's `storage` event), and then shows the Sign-in Page.

📏 **Scope:** Option B adds a listener for the `storage` event and a test with two tabs.
   **Now:** every tab follows a sign-out within a second.
   **Follow-up:** the sign-in ships with less code. The listener can come later without other changes.

➡️ A. Round 1 put "Sign out everywhere" out of scope, and an open tab on the same computer is a small risk.

**Answer:**
A

---

❓ **Q4** - **Builder's discretion**: The builder decides these alone, with the values below. Do you want to set any of them yourself?

- **Token lifetimes:** Cognito's defaults. The access token and the ID token last 1 hour, and the refresh token lasts 30 days.
- **Deletion protection on Production's user pool:** on. If the user pool is deleted, every User gets a new `sub` when the pool is created again, and their Todos lose their Owner. Staging's user pool has it off, as Staging's table does.
- **The user pool's settings:** Google is the only identity provider. Self sign-up with a password is off. Cognito's `email` and `name` attributes come from Google's `email` and `name`.
- **The sign-in library's settings:** the scopes `openid email profile`. The automatic renewal is on. The stored User lives in `localStorage`. After the callback, the library removes the code and the state from the address.
- **The Sign-in Page's text messages** ("Could not sign you in. Try again." and "Your session ended. Sign in again."): a red Mantine `Alert` inside the card, above the button, as "Could not load your todos." shows on the Home Page.
- **While the library loads the stored User, or handles the callback:** the page's background and header, with a Mantine `Loader` where the card goes. This usually lasts a fraction of a second.
- **The avatar and its tooltip:** Mantine's `Avatar` and `Tooltip`, with the sizes in `design/DESIGN.md`.
- **Names of the new AWS resources:** each name starts with the module's prefix (`local.prefix` in `infra/modules/app/`, such as `tdl-staging`), for example `tdl-staging-users`, `tdl-staging-web` and `tdl-staging-site-acl`. The forwarder's resources in `infra/account/` start with `tdl-mail`.
- **The forwarding function:** the same runtime and architecture as the API (`nodejs26.x`, `arm64`), 128 MB, a timeout of 10 seconds, and a log group with 14 days of retention.
- **The privacy policy's "Last updated" date:** the date of the commit that adds the page.
- **The first-time setup:** the spec gives a numbered checklist for the manual steps, in order: the two Google Cloud projects and their OAuth clients, the two Google secrets in Parameter Store, the `forward_to_email` value, the SES address verification, the Production Google project's publishing, and `SEED_OWNER_ID` in the root `.env`.

Everything else, the builder decides alone.

➡️ Yes, keep all these values.

**Answer:**
Yes

---
