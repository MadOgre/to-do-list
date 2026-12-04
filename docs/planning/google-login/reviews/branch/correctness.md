# Correctness review: feature/google-login (branch as a whole)

Base: 767f2350544b8c185594a0f2e915a039b80a8bbc. Scope: the code under `api/`, `frontend/src/`, `infra/`, `e2e/` and `bin/`. The planning documents were not reviewed. Rulings 04 to 12 were applied, and no finding below conflicts with a ruling.

The checks found no blocking failure path. The API side is sound. Every route has the JWT authorizer (`infra/modules/app/main.tf`), so `readOwnerId` always finds `requestContext.authorizer.jwt.claims.sub`. The dev server and `invoke.ts` both fill the same field. `/api/*` forwards the `Authorization` header (`Managed-AllViewerExceptHostHeader`). The Seed's owner checks run before any write. `deleteSeedOwnersTodos` reads every page before it deletes anything. CI builds work without Cognito settings: `user-manager.ts` throws only at run time, and `bin/build-frontend.sh` gives Vite the Terraform outputs as shell variables, which take precedence over `.env` files.

## C1: an expired stored access token can end a valid session (non-blocking)

- **Trigger:** A person is signed in on `/`. The laptop sleeps for longer than the access token's 60 minutes, then wakes, and the window gets focus. The refresh token is still valid.
- **Path:** React Query refetches `GET /api/todos` on window focus. The interceptor in `frontend/src/api/api-client.ts:12-17` reads the stored User with `userManager.getUser()` and sends its `access_token`, but it doesn't check `user.expired`. The library's automatic renewal (`automaticSilentRenew`) fires on its timer at about the same moment, so the two requests race.
  - If the request goes first, the API answers `401`. `frontend/src/query-client.ts:40-45` calls `endSession()` (`frontend/src/auth/session-end.ts:12-18`), which deletes the stored User.
  - If the renewal stores a new User before a `401` arrives from a request with the old token, `endSession()` deletes the fresh User.
- **Wrong result:** The person sees "Your session ended. Sign in again." The refresh token could have renewed the session with no screen at all. This breaks rule 6 ("An hour-long session never breaks"). The same thing can happen in a background tab whose timers the browser throttles. React-oidc-context computes `isAuthenticated` only when a User loads (`react-oidc-context.js:25`), so `SignInRequired` doesn't catch the expiry either.
- **Fix:** In the interceptor, if `user.expired` is true, `await userManager.signinSilent()` first and use the renewed token. A failed renewal already ends the session through `addSilentRenewError` or `useSignInStatus`. Another option: in the `401` handler, delete the stored User only when its `access_token` is the same one that the failed request sent.

## C2: a large incoming email crashes the forwarder, and the mail isn't forwarded (non-blocking)

- **Trigger:** Someone sends a message of about 25 MB or more to `admin@todos.msemko.com`, such as a Gmail message with a large attachment. The MIME message is then about 34 MB, and SES accepts messages of up to 40 MB.
- **Path:** `infra/account/mail-forwarder/index.mjs:32` makes a byte array (one copy) and then `Buffer.from` (a second copy). `forwarder.mjs:112` `Buffer.concat` makes a third copy. The SESv2 SDK base64-encodes `Raw.Data` for its JSON body, which adds about 4/3 of the size again. The function has `memory_size = 128` and `timeout = 10` (`infra/account/mail.tf:177-178`).
- **Wrong result:** The function runs out of memory or times out. The function has `invocation_type = "Event"` (`mail.tf:227`), so Lambda retries twice and then drops the event, and the function has no failure destination. The message stays in the bucket for 30 days, but it never reaches the developer, and nothing reports that.
- **Fix:** Raise `memory_size` (512 MB covers a 40 MB message), and raise `timeout` to about 30 s. Remove the extra copy with `Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength)`. Optionally, add an on-failure destination or an alarm on the function's `Errors` metric.

## C3: the `.env.example` placeholder passes the `SEED_OWNER_ID` check (non-blocking)

- **Trigger:** A new clone copies `.env.example` to `.env` and doesn't edit it. Then the developer runs `pnpm db:reset`, or `pnpm seed:staging` and answers yes.
- **Path:** `.env.example` sets `SEED_OWNER_ID=XXXXXXX`. `api/dev/seeds/seed-owner.ts:2-5` rejects only an unset or empty value, so `XXXXXXX` passes.
- **Wrong result:** The six Demo Todos go under the owner `XXXXXXX`, and no User can see them. Locally, the to-do screen shows an empty list with no error. On Staging, the seed also writes 6 orphan rows. The warning in `seed:staging` prints the ID, so a careful reader can catch it there. `db:reset` prints only "6 Todos written".
- **Fix:** Leave the value empty in `.env.example` (`SEED_OWNER_ID=`), so that the existing check throws its message. Another option: make `seedOwnerId` reject the placeholder too.
