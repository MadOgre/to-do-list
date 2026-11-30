#!/usr/bin/env bash
# Uploads the built frontend in frontend/dist/ to the staging bucket, clears CloudFront's saved copies, and prints the
# staging URL. It reads the bucket and the distribution from infra/envs/staging's Terraform outputs, so run pnpm build
# and terraform apply first: pnpm deploy:staging runs all three. Needs aws login.
# Usage, from any folder: bin/upload-staging-site.sh
set -euo pipefail

repo_dir="$(dirname "$0")/.."
dist_dir="$repo_dir/frontend/dist"

terraform_output() {
  terraform -chdir="$repo_dir/infra/envs/staging" output -raw "$1"
}

bucket="$(terraform_output site_bucket_name)"
distribution_id="$(terraform_output site_distribution_id)"
site_url="$(terraform_output site_url)"

# Vite puts a hash of each file's content into its name, so a file with the same name and size is the same file, and a
# rebuild uploads nothing new. Each name is new when its content changes, so the browser can keep the file for a year.
asset_cache_control="public, max-age=31536000, immutable"

# The new assets go first, so the new index.html never names a file that isn't there yet. The old assets stay until
# the end, so the old index.html still finds its files while the deploy runs.
aws s3 sync "$dist_dir/assets" "s3://$bucket/assets" --size-only --cache-control "$asset_cache_control"
# index.html keeps its name when its content changes, so the browser checks for a new one on each load.
aws s3 sync "$dist_dir" "s3://$bucket" --delete --exclude "assets/*" --cache-control "no-cache"

echo "Clearing CloudFront's saved copies..."
aws cloudfront create-invalidation --distribution-id "$distribution_id" --paths "/*" \
  --query "Invalidation.Id" --output text --no-cli-pager

# Only now, with the new index.html in place, the old assets go. The sync uploads nothing here: step one did that.
aws s3 sync "$dist_dir/assets" "s3://$bucket/assets" --delete --size-only --cache-control "$asset_cache_control"

echo "Staging: $site_url"
