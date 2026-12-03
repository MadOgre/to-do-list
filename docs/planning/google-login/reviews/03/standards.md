# Standards review, ticket 03

S1 | hard | new | - | .env.example:16-21
Rule (CODING_STANDARDS.md section 2, "Config files too"): "A comment on an option says what each value means in one short line, not the reasoning behind the option."
The SEED_OWNER_ID comment grew to 6 lines with console steps and a "stop without it" note. Cut it to one short line. The steps already live in docs/local-development.md.

S2 | judgment | new | - | api/dev/invoke-event.ts:1
Mysterious Name: `import { seedOwnerId as requireSeedOwnerId }`. The alias hides that the same function has a different name elsewhere. Rename the function to `requireSeedOwnerId` in seed-owner.ts and drop the alias.

S3 | judgment | new | - | api/tests/database/seed-staging.test.ts (fakeStagingTable)
Clever Code: `command.constructor.name === "ScanCommand"` dispatch, and a `splice(findIndex(...), 1)` that removes the last item when findIndex returns -1. Use `instanceof ScanCommand`, and delete only when the index is found.

Checked and clean: no duplicate of "demo-owner" in api/src or common/src. The long seed-staging.ts and reset-local-db.ts comments explain order, which is a why. Docs are consistent. American spelling and straight quotes are fine.
