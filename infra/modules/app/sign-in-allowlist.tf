# The Staging Allowlist: a Lambda function on the user pool's pre token generation trigger, which refuses the sign-in
# of every Google account whose email address isn't on the list. Google's Testing mode doesn't keep strangers out of an
# app that asks only for openid, email and profile (ADR 0013). Only Environments with sign_in_allowlist_enabled have
# these resources; the user pool's lambda_config in cognito.tf connects the function.
#
# The developer fills in the list by hand, in Parameter Store (docs/sign-in-setup.md, step 2), so the addresses never
# reach git. The function reads the parameter on each sign-in, so a change applies with no deploy. Terraform never reads
# the parameter, so the deploy roles need no right to it.

locals {
  allowlist_name      = "${local.prefix}-sign-in-allowlist"
  allowlist_parameter = "/${local.prefix}/sign-in-allowlist"
}

data "aws_caller_identity" "current" {}

data "aws_region" "current" {}

resource "aws_iam_role" "sign_in_allowlist" {
  count = var.sign_in_allowlist_enabled ? 1 : 0

  name = "${local.allowlist_name}-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect    = "Allow"
        Principal = { Service = "lambda.amazonaws.com" }
        Action    = "sts:AssumeRole"
      }
    ]
  })
}

resource "aws_iam_role_policy_attachment" "sign_in_allowlist_logs" {
  count = var.sign_in_allowlist_enabled ? 1 : 0

  role       = aws_iam_role.sign_in_allowlist[0].name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

# The parameter is a StringList, which needs no key to decrypt it.
resource "aws_iam_role_policy" "sign_in_allowlist" {
  count = var.sign_in_allowlist_enabled ? 1 : 0

  name = "read-allowlist"
  role = aws_iam_role.sign_in_allowlist[0].name

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "ReadAllowlist"
        Effect   = "Allow"
        Action   = "ssm:GetParameter"
        Resource = "arn:aws:ssm:${data.aws_region.current.region}:${data.aws_caller_identity.current.account_id}:parameter${local.allowlist_parameter}"
      }
    ]
  })
}

resource "aws_cloudwatch_log_group" "sign_in_allowlist" {
  count = var.sign_in_allowlist_enabled ? 1 : 0

  name              = "/aws/lambda/${local.allowlist_name}"
  retention_in_days = 14
}

# The two files of sign-in-allowlist/, with no build step: Lambda's Node.js runtime provides the AWS SDK.
data "archive_file" "sign_in_allowlist" {
  type        = "zip"
  source_dir  = "${path.module}/sign-in-allowlist"
  output_path = "${path.module}/dist/sign-in-allowlist.zip"
}

resource "aws_lambda_function" "sign_in_allowlist" {
  count = var.sign_in_allowlist_enabled ? 1 : 0

  function_name = local.allowlist_name
  role          = aws_iam_role.sign_in_allowlist[0].arn

  runtime       = "nodejs26.x"
  architectures = ["arm64"]
  handler       = "index.handler"
  filename      = data.archive_file.sign_in_allowlist.output_path
  code_sha256   = data.archive_file.sign_in_allowlist.output_base64sha256

  # Cognito waits at most 5 seconds for a trigger.
  timeout     = 5
  memory_size = 128

  environment {
    variables = {
      ALLOWLIST_PARAMETER = local.allowlist_parameter
    }
  }

  logging_config {
    log_format = "JSON"
    log_group  = aws_cloudwatch_log_group.sign_in_allowlist[0].name
  }
}

resource "aws_lambda_permission" "sign_in_allowlist_cognito" {
  count = var.sign_in_allowlist_enabled ? 1 : 0

  statement_id  = "AllowCognitoTrigger"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.sign_in_allowlist[0].function_name
  principal     = "cognito-idp.amazonaws.com"
  source_arn    = aws_cognito_user_pool.users.arn
}
