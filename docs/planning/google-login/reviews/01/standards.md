# Standards review, ticket 01

## Hard

S1. `api/dev/dev-auth.ts:8` (`type UnauthorizedResponse = { statusCode: 401; body: string };`).
Rule (CODING_STANDARDS.md, Types): "`interface` for an object shape. Write a hand-written object shape as an `interface`." Provenance: new. Severity: -.
Fix: `interface UnauthorizedResponse { statusCode: 401; body: string }`.

## Judgment

S2. `api/dev/server.ts:22` and `docs/local-development.md` (Settings table). The API now reads a new env var, `DEV_AUTH`, and `.env.example` is not in the diff. The docs say "When code starts reading a new variable, add it to `.env.example`". The ticket may have chosen to leave it out, because only the e2e config sets it. If so, record that choice. Provenance: new. Severity: -.

S3. `api/dev/dev-auth.ts:25-34` (`readPayload`) and `:42-46` (`readToken`). Possible Clever Code. `match?.[1]?.split(".")` followed by `parts?.length !== 3`, a `parts[1] ?? ""` fallback, a nested ternary with an `as TokenClaims` cast, and `const { sub, exp } = claims ?? {}` with an `isValid` check that repeats the `claims !== undefined` test. A reader must read each twice. Named steps with early returns are plainer. Provenance: new.

S4. `api/dev/dev-auth.ts:15-16`. The comment "Returns true when every request must act as the e2e user." restates what the code shows (Comments: "Don't say what the code does"). Provenance: new.

S5. `api/dev/dev-auth.ts:40` (`readToken(authorization, e2e: boolean)`). A boolean flag mixes two jobs in one function: the e2e bypass and the token check. This is a mild smell. Leave it as is unless the function grows. Provenance: new.

Checked and clean: American English, straight quotes, import order, and the `docs/structure.md` and `api/CLAUDE.md` updates. The test file's folder, `tests/database/`, matches the existing `aws-credentials-error.test.ts` (follows-local-legacy), so it is not a finding. No ADR 0002, 0003, 0014 or 0015 contradiction found in the added lines.
