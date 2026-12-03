# 06 - The Privacy Policy Page

**Status:** todo
**Blocked by:** 05
**Model:** sonnet
**Skills:** `tdd` for the test-first loop at the browser seam
**Pattern:** `frontend/src/pages/NotFound/`, with `PageLayout`: copy the Page's shape. Don't copy: its text or its link.

## What to build

Google and visitors reach the privacy policy without an account. The Privacy Policy Page at `/privacy` needs no sign-in, and follows the "Privacy policy" artboards of the design (desktop and phone, light and dark).

- The page's text is the short policy: every section of the feature's `privacy-policy.md` except the sections marked "Option A only". The contact address is `admin@todos.msemko.com`, as a `mailto:` link. "What I store" includes the item about the emails to `admin@todos.msemko.com` and their deletion after 30 days.
- The "Last updated" date is the date of the commit that adds the page.
- The Sign-in Page's footer text is "Read our Privacy Policy.", with "Privacy Policy" as the link to `/privacy`. The design's "Terms" link goes.
- The Privacy Policy Page's footer link reads "Back to sign in" and goes to `/sign-in` for a signed-out person. For a signed-in User, the link reads "Back to todos" and goes to `/`.

The design's values are in the feature's `design/DESIGN.md`, "Privacy Policy Page". Read them there before you open the canvas.

## Seam under test

Seam 1: the app in the browser at `http://localhost:9000` (Playwright, with the dev server in e2e mode). Each test writes its own stored User, or skips it for a signed-out person.

## Do not

- Don't add a terms page (Out of scope 9).
- The Privacy Policy Page uses the same theme as the Home Page (Invariant 5).
- Don't put an e2e branch into the React front end (ADR 0014).

## Testing acceptance criteria

### Rule 14 and 15: The Privacy Policy Page and its links

- [ ] **Signed out**: given no stored User; the person opens `/privacy`; then the Privacy Policy Page shows the short policy. The address stays `/privacy`.
- [ ] **Signed in**: given a signed-in User opens `/privacy`; then the same.
- [ ] **The footer link**: given the Sign-in Page; the person clicks "Privacy Policy" in "Read our Privacy Policy."; then the address becomes `/privacy`.
- [ ] **Back, signed out**: given the Privacy Policy Page, no stored User; then the footer link reads "Back to sign in". A click on it goes to `/sign-in`.
- [ ] **Back, signed in**: given the Privacy Policy Page, a signed-in User; then the footer link reads "Back to todos". A click on it goes to `/`, and the to-do screen shows.

## Acceptance criteria

- [ ] The page's text matches the short policy, section by section.
- [ ] The frontend's routing map names the Privacy Policy Page.
- [ ] `docs/structure.md` lists each new file.
- [ ] The commit checks in `docs/agents/verification.md` pass.

## Notes

(Empty. `/forge:implement` adds notes here.)
