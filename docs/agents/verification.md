# Verification

How to check work in this repo before a commit and before a PR. When a skill says "run the project's verification", it means the steps below. Run every command from the repo root.

## Before each commit

Check only the files that the commit holds:

1. Lint the committed files: `pnpm exec eslint <files>`. ESLint lints each file with its own package's config, so one command covers the root and every package. Leave out the files that ESLint doesn't lint, such as Markdown and JSON.
2. Type-check each package that holds a committed `.ts` or `.tsx` file: `pnpm --filter @to-do-list/<package> typecheck`, where `<package>` is `frontend`, `api`, `common`, `e2e` or `infra`. TypeScript can't check single files with the package's settings, so this step checks the whole package. The root's own files are JavaScript and have no type check.
3. For each problem, either fix it, or tell the developer in chat why it can wait. Commit only after one of the two.

When the commit holds no file that ESLint or TypeScript checks, such as a commit of docs only, skip these steps.

## Before a PR, before the push

Run the full set:

1. Ask the developer to stop their `pnpm dev`. `pnpm install` and the dev-server check both need it stopped.
2. Run `pnpm verify && pnpm check:dev-start`.
3. Push only when both pass, and only after the developer's yes.

`pnpm verify` runs, in this order:

- `pnpm install`
- `pnpm lint`: the root's files, then each package's
- `pnpm typecheck`: every package
- `pnpm build`: the frontend and the API's bundle
- `pnpm test`: every package's unit tests (not the end-to-end tests: `e2e` has no `test` script)
- `pnpm test:integration`: the API's Repository tests, against a DynamoDB Local of their own on port 8001. They need Java and DynamoDB Local (`bin/setup-local-deps.sh`)
- `scripts/check-infra.js`: when the branch changes `infra/`, `terraform fmt -check -recursive infra`, then `terraform init -backend=false` and `terraform validate` in each folder with a changed `.tf` file. The init touches no state. On a fresh clone, such as in CI, the init needs no AWS login. In a folder that a real `terraform init` already set up, `-backend=false` reuses the S3 backend from `.terraform/`, so the init needs the AWS login. If the login is missing or expired, ask the developer to run `aws login`

`pnpm check:dev-start` (`scripts/check-dev-start.js`) starts `pnpm dev` without the agent variables, waits until the frontend answers on port 9000 and the API on port 3000, and then stops every process it started by process ID. It refuses to start when one of the ports already answers. `pnpm verify` doesn't include it, because the PR Checks in CI run the same scripts as `pnpm verify`, and CI has no use for a dev server.

## Rules for every check

- A check that passes only through a workaround (another binary, an env var, a manual step) has failed. Report it, and agree the fix with the developer.
- Every failure seen while verifying is real, including a one-off that looks environmental. Resolve it with the developer before calling the work done.
- A flaky test is the one exception. Rerun only that test, once. If it passes, it counts as a pass, and the report names the flake. Never rerun the whole suite for a flake.
- Run the checks with the developer's own `pnpm`, Node and Terraform.
- End-to-end tests aren't part of either set. They belong to CI: the `e2e` PR Check runs them on each PR (see [`docs/ci-cd.md`](../ci-cd.md)).
- A builder runs only its own e2e specs, plus the specs of the files that it changes. Run the full e2e suite only to find an unknown failure.
