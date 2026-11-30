# The staging environment: the app's module, deployed with the name staging, behind the Staging Password.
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

  environment        = "staging"
  basic_auth_enabled = true
}

output "api_url" {
  value = module.app.api_url
}

output "site_url" {
  value = module.app.site_url
}

# bin/upload-staging-site.sh reads the next two outputs.
output "site_bucket_name" {
  value = module.app.site_bucket_name
}

output "site_distribution_id" {
  value = module.app.site_distribution_id
}

# The password commands in docs/local-development.md read this output.
output "password_store_arn" {
  value = module.app.password_store_arn
}
