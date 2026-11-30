# Standards review, ticket 01

No hard findings. Two judgment findings.

S1 (judgment, new, no severity class): api/src/database/todos-table-name.ts:1-16, api/src/database/dynamodb-client-config.ts:19, api/dev/dev-database.ts:5,13. Possible Repeated Switches: "staging" and "prod" are tested in four places (client config, table name, devDatabase, usesAws). A new environment edits all four. The cost is small, and each branch has a different job. A shared map would be harder to read than the branches. Recommend leaving it.

S2 (judgment, new, no severity class): api/dev/server.ts:17 and dev-database.ts:13. Possible Mysterious Name: `checkInvokeDatabase` and `usesAws` sit in `dev-database.ts`, whose comment still describes only the dev server's check. `checkInvokeDatabase` serves `invoke.ts`. The name is honest and the placement is acceptable. Optional: say in the file's top comment that it also holds the invoke check. Recommend leaving it.

Checked and clean: American English and straight quotes in the added lines. Import order in `invoke.ts`, `server.ts` and `todos-repository.ts`. Comments explain why. The tests cover each new branch. `docs/structure.md` is updated for the new files. ADR 0008 is updated to match the code, and the code does not contradict it.
