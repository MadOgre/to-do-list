# Standards review, ticket 04

No hard findings. Three judgment calls. I skipped the docs and the lockfile. I found no typographic quotes and no British spellings in the added lines.

## S1 judgment, new: `e2e/fixtures.ts` (the `STORED_USER_KEY` and `makeStoredUser` hunk)
Rule: CODING_STANDARDS.md section 1, "Documented features only. Don't depend on ... internals".
The fixture hand-writes the stored User under oidc-client-ts's localStorage key format. That format isn't documented as a contract. A library upgrade could break it without a type error. The comment admits the dependency. The alternative is to drive a fake sign-in, which is much heavier, so I recommend leaving this as it is. Pinning `oidc-client-ts` to the exact version 3.5.0 already helps.

## S2 judgment, new: `frontend/src/auth/use-sign-in-status.ts:20-27` (the renewal effect)
Smell: Clever Code. The hook combines a ref guard, an `renewalEnded` state, and `auth` (a new object on every render) in the effect's dependency array. A reader must work out why the effect doesn't loop. The comments help. A plainer option is to depend on `auth.signinSilent` only. I'm not sure it is simpler, so leave it unless a bug shows up.

## S3 judgment, new: `frontend/src/auth/user-manager.ts:19-21` (the `metadata` comment)
Rule: section 2, "Keep comments true".
The comment says "Cognito's endpoints", but `metadata` gives only `token_endpoint`. Change the comment to "Cognito's token endpoint".
The next comment, "Renews the access token shortly before it expires", only says what the option does. This breaks "Don't say what the code does". Remove it, or give the reason.
