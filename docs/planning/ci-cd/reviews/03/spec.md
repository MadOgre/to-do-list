# Spec review: ticket 03, the ruleset on `master`

Diff: commit a0022f8 against base 38a6c8b. Rulings: none.

## Findings

No findings.

## What I checked

- "A JSON file in the repo holds every rule of the ruleset": `.github/rulesets/master.json` exists, with `pull_request`, `required_status_checks` and `bypass_actors: []`.
- "the six checks by their exact names": the contexts `lint`, `typecheck`, `build`, `unit-tests`, `terraform` and `e2e` match the job IDs in `.github/workflows/pr-checks.yml:19-73`. No job sets a `name:`, so the job IDs are the check names. `integration_id` 15368 is the GitHub Actions app, so only Actions checks count. The doc says this at `docs/ci-cd.md:43`.
- "an up-to-date branch": `strict_required_status_checks_policy: true` (`.github/rulesets/master.json:33`).
- "allows only merge commits": `allowed_merge_methods: ["merge"]` (`.github/rulesets/master.json:27`).
- "its bypass list is empty": `bypass_actors: []` (`.github/rulesets/master.json:11`).
- "GitHub refuses a direct push": the `pull_request` rule blocks any push to `master` that doesn't come through a PR.
- "the one `gh api` command ... as step 3 of the first-time setup": `docs/ci-cd.md:61-67`. The step says what the command does and how to check the result, as the Pattern asks. The repo slug `MadOgre/to-do-list` matches the spec (SPEC.md:273).
- "what to do in an emergency": `docs/ci-cd.md:51-55`. The steps turn the ruleset off, merge, and turn it on again.
- "The structure doc lists each new file": `docs/structure.md:64-67`.
- Do-not list: the diff has no bypass, keeps the up-to-date rule, keeps the rules in the repo, and adds no Terraform GitHub provider.
- Testing acceptance criteria: the ticket has no automated test. All boxes are unticked, and the closing manual check is still to come. There is no test to inspect, and no seam drift.

## Notes (not findings)

- The comment at `.github/workflows/pr-checks.yml:17` and the rename warning at `docs/ci-cd.md:47` are small, supporting additions. They are not scope creep.
- The ruleset has no `deletion` rule, so an admin could still delete `master`. Neither the spec nor the ticket asks for this rule.
