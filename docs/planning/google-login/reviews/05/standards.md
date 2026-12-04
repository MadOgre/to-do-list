# Standards review, ticket 05

Rulings checked: none applies to these findings.

## Hard

S1. e2e/tests/continue-with-google.spec.ts:~88-210 (new file). Provenance: new. Severity: -.
Rule, CODING_STANDARDS.md section 9: "Put one `test.describe` in each file". The file has one top-level describe and three nested ones ("when the person isn't signed in", "when the person is signed in", "when the person signed in in a second tab during a sign-in"). The nesting is there to vary `test.use({ signedIn })`. Either flatten it or get a ruling.

## Judgment

S2. e2e/tests/continue-with-google.spec.ts:~121. Provenance: new. Possible Duplicated Code: the test hard-codes "https://auth.e2e.invalid" while `FAKE_COGNITO_DOMAIN` is already imported. The file uses the constant everywhere else. Build the expected URL from the constant.

S3. frontend/src/pages/SignIn/SignIn.tsx and SignInCallback.tsx. Provenance: new. Possible Divergent Change or inconsistency: SignIn starts the redirect through `useAuth()`, and SignInCallback finishes it through `userManager` directly. One sign-in flow now has two access paths to the library. Consider using one path.

S4. frontend/src/pages/SignIn/SignIn.tsx, the `signInFailed` initializer. Provenance: new. Possible Clever Code: `(location.state as SignInPageState | null)?.signInFailed ?? false` is a cast, then an optional chain, then a default, inside a lazy `useState`. The effect that clears the history state adds a second read of `location.state`. Plainer: a named `const state = location.state as SignInPageState | null;`.

S5. frontend/src/main.tsx, the new comment. Provenance: new. Rule, CODING_STANDARDS.md section 2 ("Keep comments short and plain"). "...which loads no stored User after a failed callback" is hard to parse. Shorten it to say why `skipSigninCallback` is set.

S6. e2e/tests/continue-with-google.spec.ts, `expectSignInError`. Provenance: new. The `!` non-null assertions on `boundingBox()` results hide a failure as a TypeError. Use an explicit check, or `toBeVisible`, before reading the boxes.

No other findings. Import order, `FC` typing, the `interface` and `type` split, barrel exports, and locators (`getByRole` only) conform.
