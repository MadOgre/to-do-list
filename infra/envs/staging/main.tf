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
  domain = {
    name      = "todos-staging.msemko.com"
    zone_name = "msemko.com"
  }
  # The tag that the AWS console gave the distribution.
  site_distribution_tags = {
    Name = "ToDoList Staging"
  }
}

# The three resources that the AWS console made for staging.msemko.com, so that Terraform owns them in place of
# duplicates. Terraform skips an import block when the state holds its address already.
import {
  to = module.app.aws_acm_certificate.site[0]
  id = "arn:aws:acm:us-east-1:491043015123:certificate/77785ff7-68dd-45c1-99f8-2c98d9752f53"
}

# A record's import ID is <zone ID>_<record name>_<type>.
import {
  to = module.app.aws_route53_record.site_certificate_validation[0]
  id = "Z02782663TI347Z0A0O6C__46a5d71b7777c4ab5e56b326b66edb18.staging.msemko.com_CNAME"
}

import {
  to = module.app.aws_route53_record.site[0]
  id = "Z02782663TI347Z0A0O6C_staging.msemko.com_A"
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
