# Ticket 08: Spec review

Diff: commit 460d26a. All findings are `new`.

## Findings

### S1 | wrong | new | wrong behavior on a reachable input

Ticket, "The avatar": "A first character that isn't a letter shows as it is, such as `7` or `🙂`."

`frontend/src/components/UserAvatar/UserAvatar.tsx:660` takes the first Unicode code point (`[...shownName.trim()]`), not the first grapheme. A single-code-point emoji such as `🙂` works, and the e2e test covers it. An emoji made of several code points shows only its first part:

- A flag such as `🇺🇦` shows a lone regional indicator.
- An emoji with a skin tone such as `👍🏽` loses the tone.
- A ZWJ sequence such as `👨‍👩‍👧` shows `👨`.

A name in NFD form, such as `e` followed by a combining acute accent, shows `E` with no accent. A Google display name can start with any of these. `Intl.Segmenter` with `granularity: "grapheme"` takes the whole first character.

## Checked, no finding

- Rule 8 scenarios (`e2e/tests/avatar.spec.ts:206-243`): each test sets its Given through the `userProfile` fixture at seam 1. Each test checks the letter, the accessible name and the tooltip as literal values. The blank-name and emoji tests cover the first acceptance criterion.
- Rule 9 "Sign out" (`e2e/tests/sign-out.spec.ts:339-355`): the test checks the method, `token=e2e-refresh`, the `/logout` origin and path, `client_id` and `logout_uri` as literals. The test checks the deletion of the stored User through behavior: `SignIn.tsx:41-43` redirects a signed-in person to `/`, so the visible "Continue with Google" button proves the stored User is gone. The `alert` count of 0 covers "no error text", because Mantine's `Alert` has the `alert` role.
- "The revoke request fails" (`:357-366`) uses `route.abort()`, a network error. "After signing out" (`:368-375`) has the correct Given and Then.
- A hanging revoke: `AbortSignal.timeout(5000)` (`use-sign-out.ts:440`), with a test at `:377-388`.
- The step order matches the ticket: clear the cache, revoke, `removeUser`, `/logout`. The code uses a plain `fetch` and no `revokeTokens`. The code has no e2e branch and no listener for other tabs.
- The sizes, the colors (`--mantine-color-body` is the card color in this theme), the gaps and the focus ring match DESIGN.md, "Home Page header, signed in".
- No tautological tests and no seam drift. All tests run at seam 1 and use `page.route`.
- `frontend/CLAUDE.md` and `docs/structure.md` name every new file.
- The `headerActions` prop on `PageLayout` only places the header controls. The Sign-in Page looks the same as before. This prop isn't scope creep.
