# Standards review, ticket 03

No hard findings. The diff matches ADR 0018, ADR 0008 and ADR 0003 (its update note), and the e2e/api CLAUDE.md maps.

## S1 (judgment, new)
`api/dev/reset-local-db.ts:~90`, `resetTableName`: `todosTable(database === "e2e" ? "e2e" : "local", env).name` builds a full DynamoDB client (via `databaseClient`) only to read a name. The ternary also hides the rule "staging and prod reset the local table". Possible Feature Envy and Clever Code. A named value would read plainer: `const resetDatabase = database === "e2e" ? "e2e" : "local";`. Low value. Leave it if the client is cheap.

## S2 (judgment, new)
`api/tests/database/reset-local-db.test.ts`: the DATABASE message string is repeated in two tests, and a similar one lives in `database.ts`. Possible Duplicated Code. Import `UNKNOWN_DATABASE_MESSAGE` instead.
