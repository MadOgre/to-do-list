# Settings for the whole AWS account, not for one environment: the monthly cost budget and its alerts, the AWS login
# of the deploy workflows in .github/workflows/, and the email forwarder in mail.tf. Apply it from the laptop only, so
# a CI role never changes its own permissions (ADR 0011).

terraform {
  required_version = "~> 1.16"

  backend "s3" {
    bucket       = "to-do-list-tfstate-d9a7bc3a"
    key          = "account/terraform.tfstate"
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
}

variable "alert_email" {
  type        = string
  description = "The email address that AWS Budgets sends cost alerts to"
}

variable "forward_to_email" {
  type        = string
  description = "The email address that gets the mail to admin@todos.msemko.com. A verified SES email identity, made outside Terraform"
}

resource "aws_budgets_budget" "monthly" {
  name         = "monthly-cost"
  budget_type  = "COST"
  limit_amount = "10"
  limit_unit   = "USD"
  time_unit    = "MONTHLY"

  notification {
    notification_type          = "ACTUAL"
    comparison_operator        = "GREATER_THAN"
    threshold                  = 80
    threshold_type             = "PERCENTAGE"
    subscriber_email_addresses = [var.alert_email]
  }

  notification {
    notification_type          = "ACTUAL"
    comparison_operator        = "GREATER_THAN"
    threshold                  = 100
    threshold_type             = "PERCENTAGE"
    subscriber_email_addresses = [var.alert_email]
  }
}

# Lets GitHub Actions jobs sign in to AWS with the short-lived token that GitHub gives each job. One per account.
resource "aws_iam_openid_connect_provider" "github" {
  url            = "https://token.actions.githubusercontent.com"
  client_id_list = ["sts.amazonaws.com"]
}

# Only jobs from this repo in the named GitHub environment, which allows only master, can take a deploy role.
# The repo sends immutable subjects: "<owner>@<owner id>/<repo>@<repo id>", so a new repo with the same name can't match.
locals {
  github_trust_policy = {
    for environment in ["staging", "production"] : environment => jsonencode({
      Version = "2012-10-17"
      Statement = [
        {
          Effect    = "Allow"
          Principal = { Federated = aws_iam_openid_connect_provider.github.arn }
          Action    = "sts:AssumeRoleWithWebIdentity"
          Condition = {
            StringEquals = {
              "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com"
              "token.actions.githubusercontent.com:sub" = "repo:MadOgre@2278723/to-do-list@1394103704:environment:${environment}"
            }
          }
        }
      ]
    })
  }

  # The services that Terraform and bin/upload-frontend.sh use, and IAM only on the app's roles (tdl-*). The policy
  # stops mistakes; the trust policy is the main protection. A new kind of resource in infra/modules/app/ needs its
  # service here first.
  deploy_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "acm:*",
          "apigateway:*",
          "cloudfront:*",
          "cognito-idp:*",
          "dynamodb:*",
          "lambda:*",
          "logs:*",
          "pricingplanmanager:*",
          "route53:*",
          "s3:*",
          "wafv2:*",
        ]
        Resource = "*"
      },
      # Terraform reads each Environment's Google client secret, and nothing else in Parameter Store. The AWS managed
      # key aws/ssm decrypts the secret, and that key's policy lets in each role that may read the parameter, so the
      # role needs no kms rights.
      {
        Effect   = "Allow"
        Action   = "ssm:GetParameter"
        Resource = "arn:aws:ssm:*:*:parameter/tdl-*/google-client-secret"
      },
      {
        Effect   = "Allow"
        Action   = "iam:*"
        Resource = "arn:aws:iam::*:role/tdl-*"
      }
    ]
  })
}

# The role of the Staging deploy (.github/workflows/deploy-staging.yml). Its name doesn't start with tdl-, so the role
# can't change itself through the IAM rights of its own policy.
resource "aws_iam_role" "deploy_staging" {
  name               = "github-deploy-staging"
  assume_role_policy = local.github_trust_policy["staging"]
}

resource "aws_iam_role_policy" "deploy_staging" {
  name   = "deploy"
  role   = aws_iam_role.deploy_staging.name
  policy = local.deploy_policy
}

# The role of the Production deploy (.github/workflows/promote.yml), named like the Staging role for the same reason.
resource "aws_iam_role" "deploy_production" {
  name               = "github-deploy-production"
  assume_role_policy = local.github_trust_policy["production"]
}

resource "aws_iam_role_policy" "deploy_production" {
  name   = "deploy"
  role   = aws_iam_role.deploy_production.name
  policy = local.deploy_policy
}

# Step 2 of the first-time setup in docs/ci-cd.md puts these ARNs into the GitHub environments staging and production.
output "staging_deploy_role_arn" {
  value = aws_iam_role.deploy_staging.arn
}

output "production_deploy_role_arn" {
  value = aws_iam_role.deploy_production.arn
}
