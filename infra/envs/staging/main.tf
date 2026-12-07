# The staging environment: the app's module, deployed with the name staging, behind the sign-in (ADR 0013).
# Deploy it from the repo's root with `pnpm deploy:staging`.

terraform {
  required_version = "~> 1.16"

  backend "s3" {
    bucket       = "to-do-list-tfstate-d9a7bc3a"
    key          = "envs/staging/terraform.tfstate"
    region       = "us-east-1"
    use_lockfile = true
    encrypt      = true
  }

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.68"
    }
    archive = {
      source  = "hashicorp/archive"
      version = "~> 2.8"
    }
  }
}

provider "aws" {
  region = "us-east-1"

  default_tags {
    tags = {
      project     = "to-do-list"
      environment = "staging"
    }
  }
}

module "app" {
  source = "../../modules/app"

  environment = "staging"
  # Search engines stay out of Staging.
  noindex_enabled = true
  domain = {
    name      = "todos-staging.msemko.com"
    zone_name = "msemko.com"
  }
  # The tag that the AWS console gave the distribution.
  site_distribution_tags = {
    Name = "ToDoList Staging"
  }

  # The client ID of the Staging Google Cloud project's OAuth client (docs/sign-in-setup.md, step 1).
  google_client_id = "363100231423-e13svjjf3vf4qi9n2tnpfaq57s9pphit.apps.googleusercontent.com"
  # pnpm dev signs in with Staging's user pool.
  localhost_sign_in_enabled = true
  # Only the Google accounts on the Staging Allowlist can sign in (docs/sign-in-setup.md, step 2).
  sign_in_allowlist_enabled = true
}

output "api_url" {
  value = module.app.api_url
}

output "site_url" {
  value = module.app.site_url
}

# bin/build-frontend.sh reads the next two outputs. Locally, frontend/.env.local holds Staging's values
# (docs/sign-in-setup.md, step 6).
output "cognito_domain" {
  value = module.app.cognito_domain
}

output "cognito_client_id" {
  value = module.app.cognito_client_id
}

# bin/upload-frontend.sh reads the next two outputs.
output "site_bucket_name" {
  value = module.app.site_bucket_name
}

output "site_distribution_id" {
  value = module.app.site_distribution_id
}
