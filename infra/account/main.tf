# Settings for the whole AWS account, not for one environment: the monthly cost budget and its alerts, and the AWS
# login of the deploy workflows in .github/workflows/. Apply it from the laptop only, so a CI role never changes its own
# permissions (ADR 0011).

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
  }
}

provider "aws" {
  region = "us-east-1"
}

variable "alert_email" {
  type        = string
  description = "The email address that AWS Budgets sends cost alerts to"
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

# The role of the Staging deploy (.github/workflows/deploy-staging.yml). Its name doesn't start with tdl-, so the role
# can't change itself through the IAM rights of its own policy.
resource "aws_iam_role" "deploy_staging" {
  name = "github-deploy-staging"

  # Only jobs from this repo in the GitHub environment staging, which allows only master, can take the role.
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect    = "Allow"
        Principal = { Federated = aws_iam_openid_connect_provider.github.arn }
        Action    = "sts:AssumeRoleWithWebIdentity"
        Condition = {
          StringEquals = {
            "token.actions.githubusercontent.com:aud" = "sts.amazonaws.com"
            "token.actions.githubusercontent.com:sub" = "repo:MadOgre/to-do-list:environment:staging"
          }
        }
      }
    ]
  })
}

# The services that Terraform and bin/upload-frontend.sh use, and IAM only on the app's roles (tdl-*). The policy
# stops mistakes; the trust policy above is the main protection. A new kind of resource in infra/modules/app/ needs
# its service here first. cloudfront-keyvaluestore stays out, so the role can't read the Staging Password (ADR 0004).
resource "aws_iam_role_policy" "deploy_staging" {
  name = "deploy"
  role = aws_iam_role.deploy_staging.name

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "acm:*",
          "apigateway:*",
          "cloudfront:*",
          "dynamodb:*",
          "lambda:*",
          "logs:*",
          "route53:*",
          "s3:*",
        ]
        Resource = "*"
      },
      {
        Effect   = "Allow"
        Action   = "iam:*"
        Resource = "arn:aws:iam::*:role/tdl-*"
      }
    ]
  })
}

# Step 2 of the first-time setup in docs/ci-cd.md puts this ARN into the GitHub environment staging.
output "staging_deploy_role_arn" {
  value = aws_iam_role.deploy_staging.arn
}
