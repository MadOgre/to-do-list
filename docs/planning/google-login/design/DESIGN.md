# Design: google-login

The developer's design canvas, "Google Login": https://claude.ai/artifact/4zycGTPqxx9ANRAaVeGGZ9

It uses the project's design system, "To-Do List" (https://claude.ai/code/artifact/6133164f-2924-4b58-9520-2e3427112637). Read these values before you open the canvas again.

## Artboards

| Artboard | File in the canvas | Size |
| --- | --- | --- |
| Sign in with Google | `project/Main.dc.html` | 1440 × 900, fluid |
| Sign in with Google · Mobile | `project/Mobile.dc.html` | 390 × 844 |
| Todos · signed in | `project/Todos.dc.html` | 1440 × 900, fluid |
| Todos · signed in · Mobile | `project/TodosMobile.dc.html` | 390 × 844 |
| Privacy policy | `project/Privacy.dc.html` | 1440 × 1500, fluid |
| Privacy policy · Mobile | `project/PrivacyMobile.dc.html` | 390 × 1560 |

Each artboard has a light and a dark theme, switched by the theme toggle.

## Sign-in Page

The design calls it the login page. The project's name is the Sign-in Page (decisions.md, "Sign in and sign out").

- Background image and header height: the same as the Home Page (300 px desktop, 200 px below 48em).
- Column: max width 588 px, side padding 24 px. Top padding 70 px desktop, 48 px phone. Gap 48 px desktop, 40 px phone.
- Header: the "TODO" wordmark and the theme toggle, as on the Home Page.
- Card: radius 5 px, the theme's card color and shadow.
  - Body padding 48 px 24 px 40 px (phone 32 px 20 px 28 px), gap 24 px (phone 16 px).
  - Title "Sign in", 22 px bold (phone 16 px).
  - Text "Pick up your todos on any device.", 18 px (phone 12 px), line height 1.4 (phone 1.5).
  - Button "Continue with Google": full width, height 64 px (phone 48 px), 18 px text (phone 12 px), 1 px border in the theme's border color, radius 5 px, Google's four-color "G" icon 24 px (phone 20 px), gap 16 px (phone 12 px). Hover (phone: also active): the border becomes the check gradient, `hsl(192, 100%, 67%)` to `hsl(280, 87%, 65%)` at 135°. Focus: 2 px outline `hsl(220, 98%, 61%)`, offset 2 px.
  - Footer: a 1 px top border, padding 20 px 24 px (phone 16 px 20 px), 14 px text (phone 12 px), line height 1.5. Text: "By continuing you agree to the Terms and Privacy Policy." Links `hsl(220, 98%, 61%)`, hover `hsl(220, 98%, 50%)`. The footer text becomes "Read our Privacy Policy.", with "Privacy Policy" as the link to `/privacy` (decisions.md, "The footer text on the Sign-in Page").

## Privacy Policy Page

Claude's proposal for review (round 2, Q13). It copies the Sign-in Page's background, header, column and card.

- Card body: padding as on the Sign-in Page, gap 32 px (phone 24 px).
- Title "Privacy Policy", 22 px bold (phone 16 px). Under it, "Last updated: [DATE]", 14 px (phone 12 px), in a dimmed text color: `hsl(236, 9%, 46%)` light, `hsl(234, 11%, 62%)` dark. These two colors are new, chosen for 4.5:1 contrast on the card. The Home Page's dimmed color fails that contrast for body-size text.
- Opening sentence, 18 px (phone 12 px), line height 1.4 (phone 1.5).
- Each section: a heading 18 px bold (phone 14 px), then text or a list, 16 px (phone 12 px), line height 1.5, gap 12 px (phone 8 px).
- The email address is a `mailto:` link in the link color.
- Footer: as on the Sign-in Page, with one link. Signed out, the link reads "Back to sign in" and goes to `/sign-in`. Signed in, it reads "Back to todos" and goes to `/` (decisions.md, rule 14 and 15).
- The text is the short policy from `privacy-policy.md`.

## Home Page header, signed in

- Right side, gap 24 px (phone 20 px): an avatar, a "Log out" button, then the theme toggle. The button's text becomes "Sign out" (decisions.md, "Sign in and sign out").
- Avatar: a 32 px circle (phone 26 px), the theme's card color, a 2 px white ring, the first letter of the name in 14 px bold (phone 12 px). Its accessible name is "Signed in as <name>", and its tooltip is "<name> · <email>".
- "Log out": a text button, 14 px bold (phone 12 px), white, underlined on hover, a 12 px hit padding, gap 16 px from the avatar (phone 12 px). Focus: 2 px white outline, offset 2 px, radius 5 px.

## Theme colors

The same as the Home Page (`frontend/src/theme/theme.ts`):

| Token | Light | Dark |
| --- | --- | --- |
| Page | `hsl(0, 0%, 98%)` | `hsl(235, 21%, 11%)` |
| Card | `hsl(0, 0%, 100%)` | `hsl(235, 24%, 19%)` |
| Text | `hsl(235, 19%, 35%)` | `hsl(236, 33%, 92%)` |
| Border | `hsl(234, 39%, 85%)` | `hsl(237, 14%, 26%)` |
| Shadow | `0 35px 25px rgba(194, 195, 214, 0.5)` | `0 35px 25px rgba(0, 0, 0, 0.5)` |
