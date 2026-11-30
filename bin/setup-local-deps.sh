#!/usr/bin/env bash
# Installs what pnpm dev and pnpm test:e2e need, if it is missing: Java, DynamoDB Local, WebKit's
# system libraries and the WebKit browser. WSL and Ubuntu only, because it uses apt. Run pnpm install
# first: the last two steps use the e2e package's Playwright.
# Usage, from any folder: bin/setup-local-deps.sh
set -euo pipefail

repo_dir="$(dirname "$0")/.."
db_dir="$repo_dir/api/.dynamodb-local"
db_jar="$db_dir/DynamoDBLocal.jar"
download_url="https://d1ni2b6xgvw0s0.cloudfront.net/v2.x/dynamodb_local_latest.tar.gz"

if command -v java > /dev/null; then
  echo "Java is installed."
else
  echo "Installing Java..."
  # A fresh WSL often has empty or stale package lists, and then apt install fails.
  sudo apt update
  sudo apt install -y openjdk-21-jre-headless
fi

if [ -f "$db_jar" ]; then
  echo "DynamoDB Local is installed."
else
  # data/ holds the tables: the dev:db script in api/package.json points -dbPath at it.
  echo "Downloading DynamoDB Local..."
  mkdir -p "$db_dir/data"
  curl -fsSL "$download_url" | tar -xz -C "$db_dir"
  echo "DynamoDB Local is installed in api/.dynamodb-local/."
fi

# The dry run needs no sudo, prints what is missing, and fails if any library is missing.
# Without --dry-run, Playwright runs apt-get with sudo itself.
if ! pnpm --dir "$repo_dir/e2e" exec playwright install-deps webkit --dry-run; then
  echo "Installing WebKit's system libraries..."
  pnpm --dir "$repo_dir/e2e" exec playwright install-deps webkit
fi

# Playwright skips the download when this Playwright version's WebKit is already there.
echo "Checking the WebKit browser..."
pnpm --dir "$repo_dir/e2e" exec playwright install webkit
