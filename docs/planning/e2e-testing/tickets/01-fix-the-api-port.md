# 01 - Fix the API's port 3000 in code

**Status:** done
**Blocked by:** None
**Model:** sonnet
**Skills:** `writing-for-agents` for the change to the API's `CLAUDE.md` routing map
**Pattern:** `api/dev/reset-local-db.ts`: copy the named constant for a fixed port, `DYNAMODB_LOCAL_PORT = 8000`; don't copy the reset's wait for the port or its start of DynamoDB Local.

## What to build

The API's dev server always listens on port 3000, as Vite fixes 9000 and `dev:db` fixes 8000. The developer no longer sets a port for the API.

- The dev server no longer reads `PORT`. The startup check for a missing `PORT` goes away.
- The startup line stays "Local API on http://localhost:3000", so the `pnpm dev` output stays the same.
- `PORT` leaves the API's example settings file, with its comment.
- A `PORT` line left in a developer's own `.env` does nothing. No other code reads `PORT`.
- The docs that name `PORT` change with the code. The spec's "The API's port 3000 becomes fixed in code" lists each doc, including the `PORT=3001 pnpm dev` example and the proxy's comment in the Vite config.

Before the change, a change of `PORT` broke the frontend, because Vite's proxy names a fixed `http://localhost:3000`.

## Seam under test

None of its own. The spec's Testing Decisions say that the fixed port 3000 needs no seam of its own. The `pnpm dev` start in the project's checks proves the change.

## Do not

- **All three ports in `.env`**: rejected because Vite and the `dev:db` script would need extra code to read the root `.env`, for ports that never change.
- Invariant 3: the fixed ports stay as they are: the frontend on 9000, the API on 3000 and DynamoDB Local on 8000. The three copies of port 8000 stay as they are.
- Invariant 6: `pnpm dev` works as it does today, with the same three servers and the same output.

## Testing acceptance criteria

None: the spec gives this change no scenario. The e2e tests of the later tickets reach the API on port 3000.

## Acceptance criteria

- [x] A short `pnpm dev` start serves the frontend on port 9000 and the API on port 3000, and prints "Local API on http://localhost:3000".
- [x] No code and no doc in the repo reads or names `PORT` for the API.
- [x] The project's checks pass: `pnpm install`, `pnpm lint`, `pnpm build`, `pnpm test` and a short `pnpm dev` start.

## Notes

Base: cae8709af297cbaf8c933447b70c63f1db7abc93
Review: round 0. Standards found nothing, and Spec found nothing (`reviews/01/`). No blocking findings, no accepted findings, 0 deferred.
- The builder changed the `PORT=3001 pnpm dev` example in `docs/local-development.md` to `DATABASE=dev pnpm dev`. The new example keeps the rule that a shell variable overrides `.env`. Spec review accepted the change.
- `docs/code-audit/code-audit-2026-11-24.md` still names `PORT`. That file is a dated record, so the builder left it as it is.
- For the next builder: port 3000 is the constant `API_PORT` in `api/dev/server.ts`. Vite's proxy in `frontend/vite.config.ts` names `http://localhost:3000` separately, so the two change together.
