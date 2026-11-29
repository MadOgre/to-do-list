# Spec review: ticket 01, fix the API's port

Diff: commit eeabaa4, against base d7c2a4e. Rulings: none.

## Result

No findings. The diff does what the ticket asks, and nothing more.

## What I checked

- "The dev server no longer reads `PORT`. The startup check for a missing `PORT` goes away." `api/dev/server.ts` replaces the read and the check with `const API_PORT = 3000;`. Met.
- "The startup line stays 'Local API on http://localhost:3000'." `app.listen(API_PORT, ...)` logs `Local API on http://localhost:${API_PORT}`, which prints the same text. Met.
- "`PORT` leaves the API's example settings file, with its comment." `.env.example` loses the comment, the `PORT=3000` line and the blank line after them. Met.
- "A `PORT` line left in a developer's own `.env` does nothing. No other code reads `PORT`." A grep for `PORT` finds no code outside the planning folders. Met.
- The docs that the spec names: `docs/local-development.md` ("The proxy", "Settings", the table row and the `PORT=3001 pnpm dev` example), `api/CLAUDE.md` and the proxy comment in `frontend/vite.config.ts`. All four changed. The `PORT=3001` example now uses `DATABASE=dev`, which keeps the paragraph's point and is a correct override. Met.
- "No code and no doc in the repo reads or names `PORT` for the API." The only matches left are in `docs/planning/` (earlier features' specs, reviews and tickets, and this feature's own planning files) and in `docs/code-audit/code-audit-2026-11-24.md`. These are historical records, not docs about how the API works today, so I don't count them against the criterion.
- Invariant 3: the ports 9000, 3000 and 8000 stay the same, and the copies of port 8000 are untouched. Met.
- Seam: the ticket has no seam and no scenario tests. The diff adds no tests, which matches the ticket.
- Scope: the diff has no behavior that the ticket did not ask for.

## Not checked here

The first and third acceptance criteria (a short `pnpm dev` start, and the project's checks) need a run. Those runs are the implementer's verification, not a static spec check.
