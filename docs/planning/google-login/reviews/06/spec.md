# Spec review: ticket 06, the Privacy Policy Page

Diff: bb9a18f..7ee4f02 (one commit). Rulings: none apply to ticket 06's behavior (the 05 ruling covers which e2e specs run).

## Summary

The diff builds what the ticket asks for:

- `/privacy` needs no sign-in.
- The page text matches every non-"Option A only" section of `privacy-policy.md`, word for word, with the `mailto:` address and the 30-day email item.
- "Last updated" is December 3, 2026, the date of the commit.
- The Sign-in Page footer reads "Read our Privacy Policy." There is no "Terms" link.
- The footer link switches between "Back to sign in" (`/sign-in`) and "Back to todos" (`/`).
- The design sizes in DESIGN.md "Privacy Policy Page" match the SCSS.
- The routing map and `docs/structure.md` are updated.
- The failed-renewal case on `/privacy` belongs to ticket 07, so its absence here is correct.
- `CardFooter` is a shared extraction that the Sign-in Page and the Privacy Policy Page both need. It is not scope creep.

All five scenario tests run at Seam 1 (Playwright, `signedIn` fixture). There is no seam drift and no tautological test.

## Findings

### F1 | partial | new | - | e2e/tests/privacy-policy.spec.ts:92-115

Criterion: "**Signed out**: ... then the Privacy Policy Page shows the short policy" (and "**Signed in**: ... then the same").

`expectShortPolicy` checks these items as literals:

- the title, the date and the intro
- the six section headings, and that the Option A headings are absent
- one phrase: "the stored original is deleted after 30 days"
- the first `mailto:` link only (`.first()`)

The body text of the other sections is not checked: "Where it is stored", "What I don't do", "Your browser", "Deleting your data", "Changes", and four of the five "What I store" items. The second contact link, in "Deleting your data", is not checked. A wrong or missing body text still passes the test. The Then is checked only in part.

### F2 | partial | new | - | e2e/tests/privacy-policy.spec.ts:127-133

Criterion: "**The footer link**: given the Sign-in Page; the person clicks "Privacy Policy" in "Read our Privacy Policy."".

The test clicks any link named "Privacy Policy" (substring match). Nothing checks that the footer text is "Read our Privacy Policy.", or that the "Terms" link is gone (What to build, bullet 3). The page code is correct (`frontend/src/pages/SignIn/SignIn.tsx:85-87`), but the test does not cover the Given's text. This is minor.

No missing, wrong or scope-creep findings.
