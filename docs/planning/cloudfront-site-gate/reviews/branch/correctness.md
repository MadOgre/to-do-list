# Correctness review: refactor/cloudfront-site-gate

Base: 90e98eed95ece7fde759a5d7f7f14e3e60f837a1

## Result

No findings.

## What was traced

- `infra/modules/app/cloudfront-site-gate.js`: a pure rename (similarity 100%). The function code is unchanged, so `templatefile()` produces the same output, and the deployed function doesn't change.
- `infra/modules/app/site.tf`: `templatefile("${path.module}/cloudfront-site-gate.js", ...)` resolves to the moved file. `envs/staging` and `envs/prod` use the module from its local path, so `path.module` points to `infra/modules/app/`.
- `infra/tests/cloudfront-site-gate.test.ts`: `new URL("../modules/app/cloudfront-site-gate.js", import.meta.url)` resolves from `infra/tests/` to the moved file.
- No reference to the old paths (`api/cloudfront-function/`, `api/tests/cloudfront-function/`) is left in code, config or scripts. `api/tsconfig.json` includes only `src`, `dev`, `tests` and `vitest.config.ts`, and none of them named the old file.
- Root scripts: `pnpm -r dev` and `pnpm -r build` skip `@to-do-list/infra`, because the package has no `dev` or `build` script. `pnpm -r lint`, `typecheck` and `test` pick up its new scripts.
- Root `eslint.config.js` now ignores `infra`, so the root config and `infra/eslint.config.js` don't both lint the same files. `infra/eslint.config.js` is the same as `api/eslint.config.js`, which linted the function file before the move, and it also ignores `**/.terraform`.
- `scripts/check-infra.js`: `terraform fmt -check -recursive infra` now also walks `infra/node_modules`. The installed packages hold no `.tf` files, so the check still passes. `node_modules` is gitignored, so `git ls-files --others --exclude-standard` doesn't count it as a change.
- `pnpm-workspace.yaml` and `pnpm-lock.yaml`: the new importer uses only `catalog:` versions that already exist in the lock file.

## Index

(empty)
