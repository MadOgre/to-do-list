# Rulings for ci-cd

- 03: The ruleset on `master` also has a `deletion` rule, so nobody can delete `master`. Overrides: SPEC.md line "The ruleset requires a PR, the six checks, and an up-to-date branch."
- 03: `docs/ci-cd.md` gives the `PUT` command that sends a changed `master.json` to the existing ruleset, and says how to find the ruleset's id. Overrides: nothing.
- 04: The Staging deploy's run title is "Deploy Staging: `<full commit>`", because a `run-name` expression can't shorten the hash. Overrides: SPEC.md Builder's Discretion, "Deploy Staging: `<short commit>`".
