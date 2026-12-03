# 06 - The Privacy Policy Page

**Status:** done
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

- [x] **Signed out**: given no stored User; the person opens `/privacy`; then the Privacy Policy Page shows the short policy. The address stays `/privacy`.
  Test: `e2e/tests/privacy-policy.spec.ts::The Privacy Policy Page when the person isn't signed in shows the short policy, with no sign-in`
- [x] **Signed in**: given a signed-in User opens `/privacy`; then the same.
  Test: `e2e/tests/privacy-policy.spec.ts::The Privacy Policy Page when the person is signed in shows the short policy`
- [x] **The footer link**: given the Sign-in Page; the person clicks "Privacy Policy" in "Read our Privacy Policy."; then the address becomes `/privacy`.
  Test: `e2e/tests/privacy-policy.spec.ts::The Privacy Policy Page when the person isn't signed in opens from the Sign-in Page's footer link`
- [x] **Back, signed out**: given the Privacy Policy Page, no stored User; then the footer link reads "Back to sign in". A click on it goes to `/sign-in`.
  Test: `e2e/tests/privacy-policy.spec.ts::The Privacy Policy Page when the person isn't signed in links back to the Sign-in Page`
- [x] **Back, signed in**: given the Privacy Policy Page, a signed-in User; then the footer link reads "Back to todos". A click on it goes to `/`, and the to-do screen shows.
  Test: `e2e/tests/privacy-policy.spec.ts::The Privacy Policy Page when the person is signed in links back to the to-do screen`

## Acceptance criteria

- [x] The page's text matches the short policy, section by section.
- [x] The frontend's routing map names the Privacy Policy Page.
- [x] `docs/structure.md` lists each new file.
- [x] The commit checks in `docs/agents/verification.md` pass.

## Notes

Base: bb9a18f39f42fab21e2e783389792081738c9fd8

Review (round one, `docs/planning/google-login/reviews/06/`):
- Fixed, blocking: Spec F1: the short-policy test now checks every section's text and both `mailto` links.
- Fixed, blocking: Spec F2: the footer-link test now checks "Read our Privacy Policy." and that no "Terms" text shows.
- Non-blocking (`judgment`), not fixed: S1 (the inline `import("@playwright/test").Page` type in `privacy-policy.spec.ts`), S2 (hard-coded `hsl()` colors in `PrivacyPolicy.module.scss`, for contrast).
- Deferred to `observations.md`: 0.
- Full e2e suite: 56 of 56 passed, because the ticket changes `routes.tsx` (the 05 ruling).

Handoff for later builders:
- `CardFooter` in `frontend/src/components/CardFooter/` is the card's footer (a `<footer>` element). The Sign-in Page and the Privacy Policy Page use it.
- The Sign-in and Privacy Policy cards have a padding of 0, and an inner `.body` div holds the padding. The footer's top border then runs edge to edge.
- The Privacy Policy Page shows "Back to todos" for a signed-in person and "Back to sign in" for a signed-out person.
- To run one spec, pass its name as a plain argument: `env -u CLAUDECODE -u AI_AGENT pnpm test:e2e tests/<name>.spec.ts`. With `--` before the name, the whole suite runs.
