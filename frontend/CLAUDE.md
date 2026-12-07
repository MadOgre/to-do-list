# frontend/: the React app (`@to-do-list/frontend`)

A routing map for this package. Read a file only when this map points there. For the coding rules, read `CODING_STANDARDS.md` at the repo root. For a one-line note on each file, read the `frontend/` part of `docs/structure.md`.

## Data flow

Page or Shared Component → API Hook (`src/api-hooks/todos.ts`, React Query, key `["todos"]`) → API Function (`src/api/todos.ts`) → `apiClient` (axios, base URL `VITE_API_BASE_URL` = `/api`) → Vite proxy → the API's dev server on port 3000.

- Every mutation invalidates `["todos"]` when it settles, whether it worked or failed, so the list refetches.
- A failed mutation shows a pop-up message from one place: the `MutationCache` in `src/query-client.ts`. `src/api/error-text.ts` turns the API's error body into the text that people see. A failed read shows in the Page, through the query's `isError`.
- A `401` from any request, a read or a change, ends the session in the same file, with no pop-up message and no retry: `endSession` (`src/auth/session-end.ts`) deletes the stored User, and the Sign-in Page shows "Your session ended. Sign in again."
- Each request carries the stored User's access token as `Authorization: Bearer <token>`: an interceptor on `apiClient` (`src/api/api-client.ts`) reads it from the one `UserManager` (`src/auth/user-manager.ts`).
- The Todo types come from `@to-do-list/common`, through `src/types/todo.ts`.
- The Home Page keeps the Restore Demo Todos link in its code, hidden, until it gets a new use.

## Sign-in

`oidc-client-ts` runs the sign-in and keeps the stored User in `localStorage`. `react-oidc-context`'s `<AuthProvider>` (in `src/main.tsx`) gives it to `useAuth()`. Cognito's settings come from `VITE_COGNITO_DOMAIN` and `VITE_COGNITO_CLIENT_ID`, set in the gitignored `.env.local`.

- Only the to-do screen at `/` needs a sign-in: `SignInRequired` wraps it in `src/routes.tsx`. A signed-out person goes to the Sign-in Page at `/sign-in` before the Home Page renders, so no todos request goes out. Every other address needs none, such as the Privacy Policy Page at `/privacy` (`src/pages/PrivacyPolicy/`), whose footer link goes back to `/` or to `/sign-in`.
- A signed-in person who opens `/sign-in` goes to `/`.
- `useSignInStatus` (`src/auth/use-sign-in-status.ts`) decides both: loading, signed in or signed out. A stored User whose access token has expired still counts as signed in while its refresh token works: the hook renews the access token first. The library's automatic renewal only runs before the token expires.
- A failed renewal ends the session too: the hook's renewal, and the library's automatic renewal through its `silentRenewError` event. `endSession` tells each mounted `useSessionEnded` first, so `SignInRequired` and the NotFound Page send the person to `/sign-in` with `sessionEnded` in `SignInPageState`, and the Sign-in Page shows the text. On `/privacy`, the person stays, with no text. "Sign out" doesn't use `endSession`.
- While the library loads the stored User, or renews it, `PageLoader` shows the page's background and header with a `Loader`.
- The to-do screen's header shows the `UserAvatar` (the ID token's name and email, from the stored User's `profile`) and the `SignOutButton`, through `PageLayout`'s `headerActions`. "Sign out" (`useSignOut`, `src/auth/use-sign-out.ts`) clears the query cache, revokes the refresh token with a plain `fetch` (5 seconds at most), deletes the stored User, and sends the browser to Cognito's `/logout`, which sends it back to `/sign-in`.
- "Continue with Google" calls `signinRedirect` with `prompt=select_account`, so Google always shows its account chooser, and Cognito sends the browser back to the `SignInCallback` Page at `/auth/callback` (`src/pages/SignInCallback/`). The Page runs the library's callback itself: `<AuthProvider>` has `skipSigninCallback`. A failure sends a signed-out person to `/sign-in` with the navigation state `SignInPageState` (`src/types/`), and the Sign-in Page shows the text once.

## Where to find

| Task | Go to |
| --- | --- |
| Providers (Mantine, notifications, modals, React Query, the sign-in's AuthProvider, router) and the CSS load order | `src/main.tsx` |
| How a failed change is shown, a `401`, and the text for each API error | `src/query-client.ts`, `src/api/error-text.ts` |
| Add or change a route | `src/routes.tsx`, then `src/pages/<Name>/` and `src/pages/index.ts` |
| The sign-in's settings, whether a person is signed in, the end of a session, and "Sign out" | `src/auth/user-manager.ts`, `src/auth/use-sign-in-status.ts`, `src/auth/session-end.ts`, `src/auth/use-sign-out.ts` |
| The avatar and the "Sign out" button in the to-do screen's header | `src/components/UserAvatar/`, `src/components/SignOutButton/`, placed by `src/pages/Home/Home.tsx` |
| The guard of the to-do screen, the Sign-in Page, the callback page and the Privacy Policy Page | `src/components/SignInRequired/`, `src/pages/SignIn/`, `src/pages/SignInCallback/`, `src/pages/PrivacyPolicy/` |
| The to-do screen: filter state, counts, empty states, confirm dialogs, the load-error alert | `src/pages/Home/Home.tsx` |
| One UI piece (input, row, filters, footer, theme toggle, and the page layout that every Page shares: background, header, column width) | `src/components/<Name>/<Name>.tsx` and its `.module.scss` |
| Todo and filter types | `src/types/todo.ts`, `src/types/todo-filter.ts` |
| Colors, font, radius, light and dark CSS variables | `src/theme/theme.ts` |
| Theme-wide overrides of Mantine components | `src/theme/theme.module.scss` |
| Sass helpers and breakpoints (they must match the theme) | `src/styles/_mantine.scss` |
| Design sizes and colors from Figma | `docs/planning/todo-list-mvp/design/FIGMA.md` and `STYLEGUIDE.md` |
| Dev server port, `/api` proxy, `@/` alias, Sass injection, chunk-size warning limit | `vite.config.ts` |
| Unit tests: the config (with fake Cognito values), the setup (jest-dom, cleanup, the `matchMedia` stand-in) and the `render` helper with `MantineProvider` | `vitest.config.ts`, `tests/setup.ts`, `tests/test-utils/render.tsx` |
| A component's or a function's tests | `tests/components/<Name>.test.tsx`, `tests/<area>/<file>.test.ts` |

## Gotchas

- `src/main.tsx` imports Mantine's styles before ours on purpose. Keep that order.
- Import a lazy-loaded Page from its own file, never through the `@/pages` barrel.
- Render a component in a test with `render` from `tests/test-utils/render.tsx`, never Testing Library's own `render`: Mantine's components need the provider.
- The tests import Vitest's functions (`describe`, `it`, `expect`, `vi`). They aren't global, so `tests/setup.ts` runs Testing Library's `cleanup` itself.
