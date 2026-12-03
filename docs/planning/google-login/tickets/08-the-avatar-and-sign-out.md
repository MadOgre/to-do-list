# 08 - The avatar and "Sign out"

**Status:** todo
**Blocked by:** 07
**Model:** opus
**Skills:** `tdd` for the test-first loop at the browser seam
**Pattern:** `frontend/src/components/ThemeToggle/`: copy its shape for the avatar and the "Sign out" button. Don't copy: its theme logic.

## What to build

The to-do screen's header shows which account is signed in, and a "Sign out" button ends the session. The header follows the "Todos · signed in" and "Todos · signed in · Mobile" artboards of the design. The design's "Log out" text becomes "Sign out".

**The avatar.** The name and the email come from the ID token's claims: the stored User's `profile`. The avatar shows one uppercase letter: the first letter of the name. An empty name, or a name of only spaces, counts as no name. A first character that isn't a letter shows as it is, such as `7` or `🙂`. If the token has no name, the letter is the first letter of the email. The accessible name is "Signed in as <the name>", or "Signed in as <the email>" with no name. The tooltip is "<the name> · <the email>", with the name as it is, or only the email with no name. Use Mantine's `Avatar` and `Tooltip`, with the sizes in the design.

**"Sign out".** "Sign out" never stops on an error.

1. It clears the whole TanStack Query cache.
2. It sends a `POST` with the refresh token to Cognito's `/oauth2/revoke`. It waits for the revoke request for at most 5 seconds, then goes on as after a failed revoke. A failed revoke request doesn't stop the other steps.
3. It deletes the stored User.
4. The browser goes to Cognito's `/logout`, with the client ID and the `logout_uri` of `/sign-in`.

After the return, the Sign-in Page shows with no error text. Another open tab keeps working until it reloads or its access token expires.

The design's values are in the feature's `design/DESIGN.md`, "Home Page header, signed in". Read them there before you open the canvas.

## Seam under test

Seam 1: the app in the browser at `http://localhost:9000` (Playwright, with the dev server in e2e mode). Each test writes its own stored User, so the rule 8 tests change the name and the email. The e2e config's fake Cognito settings replace `auth.todos-staging.msemko.com`. The tests catch the revoke request and the trip to `/logout` with `page.route`.

## Do not

- Don't only delete the tokens on "Sign out" (Rejected Alternatives: the person could come back without Google's screen while Cognito's session lasts).
- Don't add a listener that signs out other tabs (Deferred), or "Sign out everywhere" (Out of scope 8).
- Don't show the person's Google photo (Out of scope 3).
- The Home Page keeps its layout, filters, footer and theme toggle. The header's avatar and "Sign out" button are the only additions (Invariant 4).
- Don't put an e2e branch into the React front end (ADR 0014).

## Testing acceptance criteria

### Rule 8: The avatar shows the signed-in User

- [ ] **A name**: given name `Ana Lima`, email `ana@example.com` **(Illustration)**; then the avatar shows `A`. Its accessible name is "Signed in as Ana Lima", and its tooltip is "Ana Lima · ana@example.com".
- [ ] **A lowercase name**: given name `bob stone`, email `bob@example.com`; then the avatar shows `B` (uppercase). The tooltip shows the name as it is: "bob stone · bob@example.com".
- [ ] **No name**: given no name in the token; email `cara@example.com`; then the avatar shows `C`, the first letter of the email. Its accessible name is "Signed in as cara@example.com", and its tooltip is "cara@example.com".

### Rule 9: "Sign out" ends the session

- [ ] **Sign out**: given a signed-in User on `/`; the person clicks "Sign out"; then a `POST` goes to `https://auth.todos-staging.msemko.com/oauth2/revoke` with the refresh token. The stored User is deleted. The browser goes to `/logout` with the client ID and `logout_uri=http://localhost:9000/sign-in`. After the return, the Sign-in Page shows, with no error text.
- [ ] **The revoke request fails**: given the same, but the revoke request fails with a network error; then the rest happens anyway: the stored User is deleted, and the browser goes to `/logout` and back to the Sign-in Page.
- [ ] **After signing out**: given the person opens `/` again; then the Sign-in Page shows, as in rule 1.

In the e2e run, the fake Cognito domain from the e2e config takes the place of `auth.todos-staging.msemko.com` in "Sign out".

## Acceptance criteria

- [ ] An empty or blank name counts as no name, and a first character that isn't a letter shows as it is (rule 8).
- [ ] A revoke request that hangs doesn't hold "Sign out" for more than 5 seconds (rule 9).
- [ ] The frontend's routing map names the avatar and "Sign out".
- [ ] `docs/structure.md` lists each new file.
- [ ] The commit checks in `docs/agents/verification.md` pass.

## Notes

(Empty. `/forge:implement` adds notes here.)
