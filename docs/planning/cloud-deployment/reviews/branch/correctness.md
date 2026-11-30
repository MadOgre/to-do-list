# Correctness review: feature/cloud-deployment (branch)

Base: 8260c72f3b3946b7e1eb9c835ad94acca015c9aa. Rulings in `docs/planning/cloud-deployment/rulings.md` are applied.

Code traced: `api/cloudfront-function/viewer-request.js`, `api/dev/seed-staging.ts`, `api/dev/seeds/write-todos-seed.ts`, `api/dev/reset-local-db.ts`, `api/dev/server.ts`, `api/dev/dev-database.ts`, `api/dev/aws-credentials-error.ts`, `api/src/database/dynamodb-client-config.ts` (and its caller `todos-repository.ts`), `bin/upload-staging-site.sh`, `package.json` (`deploy:staging`), `scripts/check-infra.js`, `infra/modules/app/{site,domain,variables,outputs}.tf`, `infra/envs/staging/main.tf`.

## C1 (non-blocking): the import blocks name resources that the same apply deletes

- **Place:** `infra/envs/staging/main.tf:55-69`.
- **Trigger:** The first apply imports the console certificate and the two `staging.msemko.com` records, then replaces all three. The new names force the replacement, and `create_before_destroy` deletes the old objects. After that apply, the three import IDs point at objects that no longer exist. Terraform skips an import block only while the state holds its address. If the state loses the address, the next plan fails. A `terraform destroy` followed by `pnpm deploy:staging` does this, and so do a `terraform state rm` and a lost state file.
- **Wrong result:** `terraform plan` stops with "Cannot import non-existent remote object" for the certificate ARN and for the record IDs. The developer can't deploy Staging again until someone edits the file.
- **Fix:** Remove the three `import` blocks once the import apply has run. Terraform's docs say that import blocks can be removed after the import. Or add a comment that says to remove them before a fresh deploy.

## C2 (non-blocking): the asset sync deletes the old assets before the new index.html is uploaded

- **Place:** `bin/upload-staging-site.sh:22-25`.
- **Trigger:** A deploy where the frontend changed, so Vite gives the JS and CSS files new hashed names. The first `aws s3 sync ... assets --delete` uploads the new assets and deletes the old ones. The old `index.html` is still in the bucket until line 25 runs. CloudFront's edges can also hold the old `index.html` until the invalidation is done.
- **Wrong result:** A visitor who loads the page in that window gets the old `index.html`. The bucket then answers its old `assets/*.js` with 403, and the page stays blank until a reload. An open tab that loads a lazy chunk later fails the same way. The comment on lines 19-20 covers only the opposite case: a new `index.html` with assets that are missing.
- **Fix:** Upload the assets without `--delete`, upload `index.html` and the root files, and only then run `aws s3 sync "$dist_dir/assets" "s3://$bucket/assets" --delete --size-only`. Run the invalidation after that. The spec's "the upload deletes `assets/old-a1b2.js`" still holds.

## Paths checked with no finding

- **The viewer-request function:** I traced these Authorization values: none, an empty one, `Basic` with no credentials, a double space, bad base64, bytes that aren't valid UTF-8, no colon, and a colon inside the password. Each one returns `false` and so gets 401, or it compares the password correctly. A missing or empty KVS key gives 401 to everyone. `/`, `/todos/` and `/api` (no slash) go to `index.html`. `/api/...` passes through unchanged. Ruling 02 covers the UTF-8 decoding.
- **Seed Staging:** Every scan page is read before the first delete. An empty table gives "Deleted 0". `yes` is compared exactly. A missing table and a missing login are both checked before the warning. The spec accepts a failure part-way through.
- **`dynamoDbClientConfig`:** `staging` gives the region only. The Lambda gets no `DATABASE`, so it keeps the SDK defaults. `devDatabase` throws at startup for any other value.
- **The domain module:** With `domain = null`, every resource has `count = 0`, so `var.domain.zone_name` is never read. `one()` handles the single validation option of a one-name certificate.
- **The `/api/*` behavior:** It uses no caching, all methods and every viewer header except Host. The function runs before the cache, so a cached object is never served without the password.
