# Spec review: ticket 07, a failed renewal or a `401` ends the session

Diff: ee53e92..59ee71a (one commit). Rulings checked: none apply to this ticket's behavior. The 05 ruling on which e2e specs to run is about process.

## Findings

### S1 | partial | new | wrong behavior on a reachable input | frontend/src/auth/session-end.ts:28

Ticket, "What to build": "The address becomes `/sign-in` ... This includes a failed renewal on `/sign-in` itself (rule 3), and on every page except `/privacy`."

The NotFound Page (`frontend/src/pages/NotFound/NotFound.tsx:10`) uses neither `useSignInStatus` nor `useSessionEnded`. Suppose a signed-in person stays on an unknown address, and the library's automatic renewal fails there. Then `silentRenewError` calls `endSession`, which deletes the stored User. But nothing sends the person to `/sign-in`, so the address stays. No listener was mounted when `endSession` ran. So when the person later clicks "Back to your todos", `SignInRequired` passes `sessionEnded: false`, and "Your session ended. Sign in again." never shows. This path is reachable, but only in an edge case: the person must keep a 404 page open until 60 seconds before the token expires.

## Checked, no finding

- Rule 7, "The refresh token expired" (`e2e/tests/failed-renewal.spec.ts:178`): the test uses Seam 1 and `page.route` on `/oauth2/token`, with a `400` and `invalid_grant`. It checks the literal URL `/sign-in` and the literal alert text. It reloads and checks that no alert shows (each text shows once). It checks that the User is deleted by its behavior: Cognito answers again, and `/` still goes to `/sign-in`. A User that was not deleted would renew and stay on `/`, so the check can tell the two cases apart.
- Rule 7, "On the Privacy Policy Page" (`:191`): the test checks that the address stays `/privacy`, that the footer link reads "Back to sign in", that no alert shows, and that the User is deleted.
- Rule 7, "Cognito can't be reached" (`:203`): `route.abort()` gives the network error, and the test checks the same result.
- Rule 13, "Loading the list" and "A change" (`e2e/tests/unauthorized-response.spec.ts:232`, `:242`): `401` bodies through `page.route`, and literal checks. The pop-up check looks for "Could not save your change.". That is the text `getErrorText` returns for a `401` with the body `{"message":"Unauthorized"}`, so the check would catch the pop-up.
- Invariant 3: a failed change with any status other than `401` still shows its pop-up message (`frontend/src/query-client.ts:31`).
- No e2e branch in the front end (ADR 0014). `frontend/CLAUDE.md` and `docs/structure.md` are updated.
- The new `retry` predicate (`query-client.ts:36`) is not scope creep. Without it, a `401` on the list load would run React Query's 3 retries before `onError` fires. The predicate keeps the default of 3 retries for other errors.
- `failed-automatic-renewal.spec.ts` covers the library's automatic renewal, which is also in rule 7 ("every failed renewal"). It is not scope creep.

Note: no test covers the rule 3 case, a failed renewal on `/sign-in` itself. The ticket names that case only under "What to build", not as a testing criterion, so it is not an unmet criterion.
