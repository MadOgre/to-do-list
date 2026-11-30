#!/usr/bin/env bash
# The guard on pnpm deploy:prod: refuses to go on unless the working folder is clean and its commit is part of
# origin/master, so Production never gets code that isn't in master. Files that git ignores don't count.
# The Promote workflow runs pnpm deploy:prod too, so this script is the only guard.
# Usage, from the repo root: bin/guard-deploy-prod.sh
set -euo pipefail

refuse() {
  echo "deploy:prod refused: $1" >&2
  exit 1
}

git fetch --quiet origin master || refuse "can't fetch origin/master."

if [[ -n "$(git status --porcelain)" ]]; then
  refuse "the working folder has uncommitted changes."
fi

if ! git merge-base --is-ancestor HEAD origin/master; then
  refuse "$(git rev-parse --short HEAD) isn't part of origin/master. Push it through a PR first."
fi
