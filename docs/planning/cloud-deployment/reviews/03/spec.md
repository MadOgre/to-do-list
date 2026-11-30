# Spec review: ticket 03, deploy the staging site

Scope: commit 9317313 against base 8260c72. Judged against ticket 03, the spec and rulings.md (one ruling, for ticket 02, which this diff doesn't touch).

## Findings

### S1 | partial | new | - | bin/upload-staging-site.sh:31

Criterion: "**A failed invalidation**: given the invalidation fails, then you run `pnpm deploy:staging` again; then Terraform shows "No changes", **the upload copies nothing new**, and the invalidation runs."

`pnpm build` writes `frontend/dist/` again, so every file gets a new mtime. The `assets/` sync uses `--size-only` and skips the files correctly. The root sync (line 31) has no `--size-only`, so it uploads `index.html` and every other file outside `assets/` again on each rerun. `docs/local-development.md:60` says this too. The content is the same, so nothing breaks. But the developer sees `upload: ... index.html` lines in the rerun output. A literal reading of "copies nothing new" then fails at step 13 of the manual check. Either reword the scenario's Then, or tell the developer before the manual check that this output is expected.

## Checked, no finding

- Staging configuration: backend key `envs/staging/terraform.tfstate`, the same providers, `environment = "staging"`, `basic_auth_enabled = true`, `site_url` and `api_url` outputs, and no `dev` name.
- `basic_auth_enabled`: a bool with the default `true`. It only reaches the password check (`viewer-request.js:7`). `templatefile` gives `"true"`/`"false"`, as the test's `renderTemplate` does with `String(...)`. The JS source has no other `${` or `%{` that `templatefile` could break on.
- Bucket: `bucket_prefix`, all four public access blocks, an OAC policy with only `s3:GetObject` and `AWS:SourceArn`, and no website hosting.
- Distribution: `redirect-to-https`, `PriceClass_100`, the default certificate, `index.html` as the root object, no custom error response, and the function on the viewer request.
- KeyValueStore: created empty and associated with the function. Terraform never writes the password.
- `deploy:staging`: `pnpm build && terraform ... apply && bin/upload-staging-site.sh`, with no `-auto-approve`. `deploy:dev` and `infra/envs/dev/` are unchanged.
- Script: `set -euo pipefail` and a usage comment. It reads the three outputs, runs `sync --delete` with a one-year cache for assets and `no-cache` for the root files, runs one `/*` invalidation, and prints `Staging: <url>`. Files excluded from the root sync aren't deleted, so the two syncs don't conflict.
- Docs: all three files are updated, and the two password commands are correct.

## Not verifiable from the diff

- The Testing acceptance criteria are all unticked, and the seam is a manual check on AWS, so no `Test:` lines exist to check.
- The cost estimate, `terraform plan`, the manual check and `pnpm verify` are process criteria.
- Note, by the spec's design (SPEC line 231): dev doesn't set `basic_auth_enabled`. The next `pnpm deploy:dev`, if one runs before ticket 08, would therefore create a site bucket, a distribution, a function and a store in dev. This diff runs no dev apply.
