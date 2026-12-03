# Rulings

- 04: `pnpm dev:offline` sets its variables with `cross-env` 10.1.0, a root dev dependency, so the script works on native Windows too. The developer approved the package. Overrides: ticket 04's "as shell variables".
- 04: an e2e failure that comes back is a fix-round task: run the full e2e suite several times, and find the cause. Overrides: nothing.
- 04: `chunkSizeWarningLimit` goes to 800. The comment in `frontend/vite.config.ts` records the measurements: the libraries are a fixed cost of about 720 kB, and lazy loading helps only the app's own code. Overrides: the comment "Lazy-load Pages by route once there's a second one, instead of raising this again."
- 05: a builder runs only the e2e specs that its change can affect. It runs the full e2e suite once only when the ticket changes shared code (the providers, the routes, the auth module), or when the 04 ruling on a recurring e2e failure applies. Overrides: nothing.
- 08: a one-off e2e failure that has no known cause and doesn't come back in the fix round's full runs goes to `docs/planning/observations.md`, and the ticket closes. Overrides: nothing.
