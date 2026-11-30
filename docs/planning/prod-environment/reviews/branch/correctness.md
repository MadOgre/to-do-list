# Correctness review: feature/prod-environment (whole branch)

Base: 1a448d06363c637af34128872731ff65911f38b5. Rulings: none.

## Findings

### C1 (non-blocking): a tag name with a double quote makes /version.json invalid JSON

- **Trigger:** the deployed commit has a tag that contains `"`, for example `v1"rc`. Git allows `"` in a ref name (`git check-ref-format` forbids space, `~ ^ : ? * [ \`, control characters, `..` and `@{`, but not `"`).
- **Place:** `bin/upload-frontend.sh:31`, `echo "{ \"version\": \"$version\" }" >"$dist_dir/version.json"`.
- **Wrong result:** the script uploads a `/version.json` that isn't valid JSON. Nothing in the repo reads the file today, so only a person or a future tool that parses it sees the error.
- **Plainest fix:** build the file with a JSON encoder, such as `jq -n --arg v "$version" '{version: $v}'` (a new tool dependency), or refuse a `version` that contains `"` before the upload.
- **Likelihood:** low. The developer controls the tags.

## Paths checked with no finding

- `todosTableName` (api/src/database/todos-table-name.ts) with each `DATABASE` value: `staging` and `prod` ignore `TODOS_TABLE`; `local` and no value need `TODOS_TABLE`, as the deployed Lambda does (infra/modules/app/main.tf:88 sets `TODOS_TABLE` and no `DATABASE`). The e2e config sets `DATABASE=local` and `TODOS_TABLE=tdl-e2e-todos`, so e2e keeps its own table.
- dev/server.ts: the ES module imports run `todos-repository.ts` before `devDatabase`. A typo such as `DATABASE=production` builds a client with SDK defaults, then `devDatabase` throws before the server listens, so no request reaches AWS. A missing `DATABASE` and `TODOS_TABLE` throws the `TODOS_TABLE` message first, as on the base branch.
- dev/invoke.ts: `checkInvokeDatabase` runs before the dynamic import of the bundle, and `pnpm invoke` loads `../.env`, so `DATABASE=local` from `.env` passes and every other value stops before any client exists.
- `pnpm db:reset` and `pnpm seed:staging` don't use `todosTableName`, so a `DATABASE=prod` in `.env` doesn't move them.
- CloudFront Function with `basic_auth_enabled = false`: `cf.kvs()` is called only in `hasStagingPassword`, which the handler skips, so Production with no associated store doesn't fail. `/version.json` has a dot in its last segment, so the path rewrite leaves it alone.
- `count` on the KeyValueStore: the `moved` block keeps Staging's store at `[0]`; for the new Production state, the `moved` block finds nothing to move and is a no-op. `key_value_store_associations` gets the same one-item list for Staging and an empty list for Production. `password_store_arn` uses `one()`, which gives null for zero items.
- DynamoDB table: the `point_in_time_recovery` block with `enabled = false` and `deletion_protection_enabled = false` match Staging's current table, so Staging's plan has no table change from these lines.
- bin/upload-frontend.sh: a wrong or missing argument exits before any AWS call; a failed `git describe` or a missing `frontend/dist` stops the script under `set -e` before the sync. `version.json` is written before the `--delete` sync, so the sync keeps it.

## Index

C1 | non-blocking | bin/upload-frontend.sh:31 | tag containing `"` → /version.json uploaded as invalid JSON
