# Standards review, ticket 08

No hard findings. The imports, the file names, the Props naming, the barrels, the SCSS module use, and the e2e rules (fixtures import, role locators, one top-level describe) all conform. Three judgment calls remain.

## S1 (judgment, new, no severity class) frontend/src/components/UserAvatar/UserAvatar.tsx:3
Smell: Reversibility ("keep the code that depends on a vendor in one place") in CODING_STANDARDS.md section 3. The component calls `useAuth` from `react-oidc-context` directly. The other auth reads sit in `@/auth` (`use-sign-in-status`). A small hook in `@/auth` that returns the profile would keep the library in one place. Leaving it is also fine, because `Home.test.tsx` already wraps `AuthProvider` for it.

## S2 (judgment, new, no severity class) frontend/src/components/SignOutButton/SignOutButton.module.scss:31 and UserAvatar.module.scss:22
Smell: Duplicated Code. `.label` and `.letter` both hold `display: block; text-box: trim-both cap alphabetic;`. That is two uses, so the rule of three says wait. Only note it.

## S3 (judgment, new, no severity class) e2e/tests/sign-out.spec.ts:84-86
Smell: Duplicated Code. The test hard-codes `https://auth.e2e.invalid`, `e2e-client` and `http://localhost:9000`. These values also live in `fake-cognito.ts` and the Playwright config. If the test imported the constants, a change would need one edit. `FAKE_COGNITO_DOMAIN` is already imported, so the logout origin could use it.
