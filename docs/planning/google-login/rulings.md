# Rulings

- 04: `pnpm dev:offline` sets its variables with `cross-env` 10.1.0, a root dev dependency, so the script works on native Windows too. The developer approved the package. Overrides: ticket 04's "as shell variables".
- 04: `chunkSizeWarningLimit` goes to 800. The comment in `frontend/vite.config.ts` records the measurements: the libraries are a fixed cost of about 720 kB, and lazy loading helps only the app's own code. Overrides: the comment "Lazy-load Pages by route once there's a second one, instead of raising this again."
- 09: a builder runs only its own e2e specs, plus the specs of the files that it changes, never the full suite. A flaky test reruns alone, once, and a pass on the rerun counts as a pass. The report names the flake. Overrides: the earlier rulings 04 (a recurring e2e failure), 05 (which e2e tests a builder runs) and 08 (a one-off e2e failure), which this ruling replaces.
- 09: ticket 09 closes before its Staging checks of rules 2, 9 and 10 through `https://todos-staging.msemko.com`. Ticket 10 carries these checks, because they need the Staging Password gone. Overrides: ticket 09's acceptance criteria for rules 2, 9 and 10 on Staging.
