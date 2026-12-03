# Standards review, ticket 07

No hard findings. The diff follows the written rules: import order, `FC` typing, `<Name>Props`, e2e fixtures import, one `test.describe` per file, American English and straight quotes. The three judgment findings follow.

## J1 judgment, new: duplicated helper
`e2e/tests/failed-renewal.spec.ts:30` and `e2e/tests/unauthorized-response.spec.ts:5`.
Both files define `expectNoStoredUser`, with the same name, the same purpose and the same `unrouteAll`, `goto("/")` and `toHaveURL("/sign-in")` steps. The bodies differ: the first also re-mocks the token endpoint. Smell: Duplicated Code, and one name for two functions (CODING_STANDARDS.md section 1, "One name for one thing"). Only two copies exist, so the rule of three says to wait. Consider a distinct name for each, such as `expectNoRenewableUser`. Do not extract a shared helper yet.

## J2 judgment, new: module-level state and an unreleased listener
`frontend/src/auth/session-end.ts:7` and `:21`.
- `sessionEndListeners` is a module-level mutable `Set`. This is Global Data (CODING_STANDARDS.md section 3).
- `addSilentRenewError` registers at import time and is never removed. This conflicts with "Finish what you start".
- The `userManager` singleton lives as long as the page, so the leak is harmless in practice.

Recommendation: leave it as is. The alternative is harder to follow.

## J3 judgment, new: a constant that copies a library default
`frontend/src/query-client.ts:12`.
`MAX_RETRIES = 3` copies React Query's default. The comment says so, but a change to the library default would diverge silently. This is a small Speculative Generality and coupling to a default. Accept it, because the retry callback replaces the default and needs the number.
