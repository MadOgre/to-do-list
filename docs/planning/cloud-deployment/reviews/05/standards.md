# Standards review, ticket 05

No hard findings. Two judgment calls.

## S1 (judgment, new)
`api/tests/database/dev-database.test.ts:1`. The test covers `api/dev/dev-database.ts`, but it sits in `tests/database/`.
Rule: CODING_STANDARDS.md section 7, "`api/tests/` has the same folders as `api/src/`". `dev-database.ts` is not under `src/database/`.
`tests/` has no `dev/` folder and no other test for `dev/` code, so this is the first. Keep the file where it is, or add `tests/dev/`.
`docs/structure.md` already lists it under `database/`, so a move means editing that too. Low value either way.

## S2 (judgment, new)
`api/src/database/dynamodb-client-config.ts:19`. The literal `"us-east-1"` repeats the region that `infra/*/main.tf` also hard-codes.
Possible Primitive Obsession or Duplicated Code. A shared constant would be harder to follow, because Terraform and TypeScript can't share it.
The comment already says why the region is named. Recommend leaving it.

## Checked, clean
- Comments explain why. The edited comments match the new behavior.
- `.env.example` has comments, as section 5 requires.
- Spelling and quotes are fine.
- Docs, `api/CLAUDE.md` and `docs/structure.md` are updated for the new file.
- Tests exist for the new behavior.
