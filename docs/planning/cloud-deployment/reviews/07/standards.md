# Standards review, ticket 07

No hard findings. One judgment finding.

## S1 (judgment, new): Duplicated Code

`api/dev/seed-staging.ts:36-38` (diff line 36-38). The new file adds `CREDENTIALS_ERROR_NAMES`, with the same three names as `api/dev/server.ts:37`. Its comment says "The same names as the dev server's check", which admits the copy. Rule: CODING_STANDARDS.md section 3, "DRY: Each piece of knowledge has one source". The two lists change for the same reason (the set of AWS login errors), so they are not coincidental duplicates. Fix: export the list (or `isCredentialsError`) from one small shared module in `api/dev/`, and import it in both files. If the developer prefers not to touch `server.ts` in this ticket, recording it is enough. Provenance: new (the `server.ts` copy is earlier, but this diff adds the second copy). Severity class: none.

## Checked, no finding

- `import.meta.main` is documented Node behavior, so no "documented features only" issue.
- Imports follow the order rules. Arrow functions and named exports are used. Spelling and quotes are fine.
- Comments explain why. The docs, `docs/structure.md` and `api/CLAUDE.md` are updated, as CLAUDE.md requires.
- No ruling or ADR is contradicted. ADR-0006 (staging is the only cloud environment) fits: the table name is fixed to staging.
