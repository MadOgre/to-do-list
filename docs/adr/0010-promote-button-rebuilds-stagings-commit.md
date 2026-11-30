# Production deploys through a "Promote" button, and Production Tags are a record

A "Promote" workflow with a **Run workflow** button deploys Production. Its drop-down has three choices: "Staging's commit", "One release back" and "The tag below". Each choice checks out the commit, builds it again and runs `pnpm deploy:prod`. A Promote of a commit with no Production Tag creates the next tag, such as `prod-2026-12-03-1`, and pushes the tag only after the deploy passes. The tag records a release. The tag doesn't start the deploy. The button always takes what Staging runs now, so an older or untested commit can't reach Production by mistake. The same button also does a Rollback.

## Considered Options

- **An approval gate in the Staging run** (rejected). Each merge leaves one waiting run, and an approval of an older waiting run deploys older code than Staging.
- **A pushed tag or a GitHub release that starts the deploy** (rejected). The developer must find Staging's commit by hand, and a tag can name a commit that never reached Staging. A pushed tag can't be pushed again for a Rollback.
- **Reuse of Staging's built files** (rejected). GitHub deletes artifacts after 90 days, so a Rollback to an older tag needs a second path that rebuilds. The lockfile pins every package, and the build has no Environment-specific settings (ADR 0005).

## Consequences

- "One release back" learns what Production runs from the public `https://todos.msemko.com/version.json` (ADR 0009). That file also sees a laptop deploy, which GitHub's run history doesn't. So the workflow creates the tag on the runner before the deploy, and `/version.json` shows the new tag.
- A Rollback creates no tag, and a Promote of a commit that already has a Production Tag creates no second tag. One commit has at most one Production Tag, so `git describe` has one name for it.
- Tag dates are UTC dates, the runner's time zone.
