# Standards review, ticket 01

No hard findings. Two judgment findings.

## S1 (judgment, new): Duplicated Code
`api/src/database/database.ts:34-46` (`databaseClient`) repeats the client settings of `api/src/database/dynamodb-client-config.ts` (port 8000, fake credentials, us-east-1, SDK defaults). `api/src/resources/todos/todos-table.ts:17-19` also repeats the name rule of `api/src/database/todos-table-name.ts` (`tdl-staging-todos`, `tdl-prod-todos`, ADR 0008). The new files say they have no callers yet, so this is a planned overlap. Recommendation: leave it for now. Make sure that a later ticket deletes the old files, or the knowledge has two sources (DRY).

## S2 (judgment, new): Repeated Switches
`database.ts` branches on the `Database` value in `readDatabase` and `databaseClient`, and `todos-table.ts` branches again. Three small branches. The textbook fix (a map) would be harder to follow. Recommendation: leave it.

## Checked, no finding
- ADR 0018 and ADR 0008: the table names, the `DATABASE`-only choice, the leftover `TODOS_TABLE` ignored, and the deployed error message all match.
- Comments explain why. Imports and types follow the standards (`interface` for shapes).
- `docs/structure.md` and `api/CLAUDE.md` are updated for the new files.
