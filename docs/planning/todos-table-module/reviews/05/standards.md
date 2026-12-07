# Standards review, ticket 05

Two judgment findings. No hard findings.

## S1 (judgment, new, no severity class)
`api/dev/seed-staging.ts:109-110`, hunk "@@ -81,38 +78,39 @@".
The comment "whatever DATABASE and TODOS_TABLE in the root .env say" names a variable that this diff removes from `.env.example`. CODING_STANDARDS.md section 2: "Keep comments true." The ADR 0018 note says that a leftover `TODOS_TABLE` changes nothing, so the comment is not false, but it is now stale. Suggest: "whatever DATABASE in the root .env says".
The same wording is in the new test title at `api/tests/database/seed-staging.test.ts` and in `docs/planning/.../05-...md`. The test still sets TODOS_TABLE on purpose, so that one is fine.

## S2 (judgment, new, no severity class)
`api/dev/seed-staging.ts:59`, `deleteSeedOwnersTodos(documentClient, tableName, ownerId)`.
Possible Primitive Obsession or Data Clumps. It takes two strings next to each other (`tableName`, `ownerId`), so a swapped call compiles. Its caller already holds a `TodosTable`. Weak: three parameters is not a Long Parameter List. Recommend leaving it.

## Checked and clean
- ADR 0018 and ADR 0008: the Seed Staging change, the removal of `TODOS_TABLE` and the ADR 0008 update note agree with them.
- `.env.example` comments are one short line each.
- American English and straight quotes hold in the added lines.
