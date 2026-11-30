# Standards review, ticket 08

No findings. The diff only removes `infra/envs/dev/`, `pnpm deploy:dev`, and the dev references in docs. I found no violation of the written rules or the smell baseline.

Checked:
- Remaining `tdl-dev-todos` and `tdl-dev-articles` mentions name the local DynamoDB Local table, not a cloud resource. They are correct.
- `docs/structure.md`, `infra/CLAUDE.md` and `CLAUDE.md` match the removal, as `CLAUDE.md` requires.
- ADR 0006 is respected.

Out of the added lines (not findings): `docs/adr/0002-dynamodb-local-for-local-work.md` still mentions `DATABASE=dev` (history in an ADR, probably fine).
