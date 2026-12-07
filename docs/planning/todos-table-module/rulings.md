# Rulings

- 03: the developer keeps their `pnpm dev` stopped while a builder runs `env -u CLAUDECODE -u AI_AGENT pnpm test:e2e`. Overrides: nothing.
- 05: for the e2e run with a root `.env` from `.env.example`, the builder backs up the root `.env` to the scratchpad, copies `.env.example`, runs the e2e tests, then restores the root `.env` and checks it with `cmp`. Overrides: nothing.
- 05: any Google account can sign in to Staging, against ADR 0013. The fix is a later feature, recorded in `docs/planning/observations.md`. Overrides: nothing.
- 05: `pnpm dev:offline` goes in a later feature, recorded in `docs/planning/observations.md`. This branch keeps the script and invariant 8. Overrides: nothing.
