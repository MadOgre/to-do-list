# Standards review, ticket 02

No findings. I checked the added lines in api/dev/invoke-database.ts, server-database.ts, server.ts, invoke.ts, the new tests and the docs against CODING_STANDARDS.md, api/CLAUDE.md and ADRs 0002, 0008 and 0018.

- Comments explain why (no default so nobody reaches AWS by accident; same client settings as requests).
- Named exports, arrow functions, import order and kebab-case file names follow the rules.
- The message comes from the single constant UNKNOWN_DATABASE_MESSAGE, with no duplication.
- Straight quotes and American English are used.
