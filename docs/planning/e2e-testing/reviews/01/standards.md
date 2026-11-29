# Standards review, ticket 01

No findings. The diff removes PORT and fixes the API port at 3000. I checked it against the project rules and the smell baseline.

- The `API_PORT` constant has a clear name and a comment that says why. It is not Primitive Obsession.
- Port 3000 appears in `api/dev/server.ts` and in `frontend/vite.config.ts`. Both comments name the other place. I judge this acceptable and don't suggest an extraction, because the two packages share no config.
- Docs are consistent. No stale `PORT` reference remains outside the planning docs and the audit history.
- Style: double quotes and an arrow-function style are kept. No import changes. No ADR is contradicted.
