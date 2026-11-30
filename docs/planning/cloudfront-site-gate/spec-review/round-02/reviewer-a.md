# Spec review: reviewer a

## Paraphrase

I would move the CloudFront Function with `git mv` to `infra/modules/app/cloudfront-site-gate.js` and change the `templatefile()` path in `site.tf`. I would make `infra/` the workspace package `@to-do-list/infra`. It gets a `package.json` with `test`, `lint` and `typecheck`, plus a `vitest.config.ts`, a `tsconfig.json` and an `eslint.config.js`, all copied from `api/` and cut down. It joins `pnpm-workspace.yaml`, and the root ESLint ignore list gets `infra`. I would move the test to `infra/tests/cloudfront-site-gate.test.ts` and change only the file path it reads. I would delete the old folders in `api/`, update the docs (file map, `infra/CLAUDE.md`, comments), and remove the observation. The AWS name and the Terraform address stay the same. `terraform plan` must show no change. I would commit twice.

## Findings

None
