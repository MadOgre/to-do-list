# The production environment: the app's module, deployed with the name prod, open to everyone with no password.
# Deploy it from the repo's root with `pnpm deploy:prod`.

terraform {
  required_version = "~> 1.16"

  backend "s3" {
    bucket       = "to-do-list-tfstate-d9a7bc3a"
    key          = "envs/prod/terraform.tfstate"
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
      environment = "prod"
    }
  }
}

module "app" {
  source = "../../modules/app"

  environment        = "prod"
  basic_auth_enabled = false
  domain = {
    name      = "todos.msemko.com"
    zone_name = "msemko.com"
  }
  # The tag that the AWS console shows as the distribution's name.
  site_distribution_tags = {
    Name = "ToDoList Production"
  }

  # A terraform destroy fails at the table, and lost or changed Todos can come back from the last 35 days.
  # docs/local-development.md gives the steps to delete Production on purpose.
  deletion_protection_enabled    = true
  point_in_time_recovery_enabled = true

  # The client ID of the Production Google Cloud project's OAuth client (docs/sign-in-setup.md, step 1).
  google_client_id = "922265566223-an61u28us5ilgvln4jq34e45eg3al31d.apps.googleusercontent.com"
  # A deleted user pool loses every Owner (ADR 0015).
  user_pool_deletion_protection_enabled = true
}

output "api_url" {
  value = module.app.api_url
}

output "site_url" {
  value = module.app.site_url
}

# bin/build-frontend.sh reads the next two outputs.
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
