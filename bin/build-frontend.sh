#!/usr/bin/env bash
# Builds the React front end into frontend/dist/ with one Environment's Cognito settings, which it reads from the
# Terraform outputs in infra/envs/<environment>. The settings exist only after terraform apply, so pnpm deploy:staging
# runs this script after the apply, and before bin/upload-frontend.sh. Needs aws login.
# Usage, from any folder: bin/build-frontend.sh staging|prod
set -euo pipefail

usage="Usage: bin/build-frontend.sh staging|prod"

if [[ $# -ne 1 ]]; then
  echo "$usage" >&2
  exit 1
fi

environment="$1"
case "$environment" in
  staging | prod) ;;
  *)
    echo "$usage" >&2
    exit 1
    ;;
esac

repo_dir="$(dirname "$0")/.."

terraform_output() {
  terraform -chdir="$repo_dir/infra/envs/$environment" output -raw "$1"
}

# Shell variables win over frontend/.env.local, which holds Staging's values on the laptop. pnpm build already ran
# the type check, so only Vite runs here.
VITE_COGNITO_DOMAIN="$(terraform_output cognito_domain)"
VITE_COGNITO_CLIENT_ID="$(terraform_output cognito_client_id)"
export VITE_COGNITO_DOMAIN VITE_COGNITO_CLIENT_ID
pnpm --dir "$repo_dir/frontend" exec vite build
