# The ruleset on `master` has no bypass, and lives in the repo as JSON

A ruleset on `master` requires a PR and the six PR Checks, and requires the branch to be up to date with `master`. The ruleset allows only merge commits, and has an empty bypass list. Nobody can merge a PR with a red or missing check, the repo admin included. Claude Code uses the developer's own `gh` login, so an admin bypass would also let an agent merge a red PR with `gh pr merge --admin`. The ruleset's JSON lives in the repo, and the developer sends the JSON to GitHub with one `gh api` command from `docs/ci-cd.md`.

## Considered Options

- **An admin bypass** (rejected). It opens the bypass to every agent with the developer's login.
- **No up-to-date rule** (rejected). Two PRs could combine into code that no check saw, and the Staging deploy doesn't run the checks again.
- **The ruleset by hand on the website** (rejected). Nothing in the repo would record the settings.
- **The ruleset in Terraform, with the GitHub provider** (deferred). It needs a new provider and a GitHub token with admin rights.

## Consequences

- In an emergency, such as a GitHub outage that breaks the checks, the developer turns the ruleset off in **Settings → Rules → Rulesets**. The developer then merges, and turns the ruleset on again.
- GitHub doesn't read the JSON file by itself. A change to the file has no effect until the developer sends the file again.
- After each merge, every other open PR needs an **Update branch** click and a new run of the PR Checks.
