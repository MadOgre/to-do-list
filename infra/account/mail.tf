# The email forwarder for admin@todos.msemko.com, the privacy policy's address. SES receives the mail for
# todos.msemko.com, stores each message for admin@ in the bucket, and starts the function, which sends the message on
# to forward_to_email. It lives in the account configuration because one account and region have only one active
# receipt rule set.

locals {
  mail_domain       = "todos.msemko.com"
  mail_recipient    = "admin@${local.mail_domain}"
  mail_name         = "tdl-mail"
  mail_rule_set     = "${local.mail_name}-rules"
  mail_receipt_rule = "${local.mail_name}-admin"

  # Written out, not taken from the rule, because SES checks the bucket policy and the function's permission when it
  # creates the rule.
  mail_receipt_rule_arn = "arn:aws:ses:us-east-1:${data.aws_caller_identity.current.account_id}:receipt-rule-set/${local.mail_rule_set}:receipt-rule/${local.mail_receipt_rule}"
}

data "aws_caller_identity" "current" {}

# The existing msemko.com zone, which Terraform only looks up and never owns.
data "aws_route53_zone" "mail" {
  name         = "msemko.com"
  private_zone = false
}

# SES verifies the domain once it finds the three DKIM records below. The verified domain lets SES receive its mail and
# send from admin@.
resource "aws_sesv2_email_identity" "mail_domain" {
  email_identity = local.mail_domain
}

resource "aws_route53_record" "mail_dkim" {
  count = 3

  zone_id = data.aws_route53_zone.mail.zone_id
  name    = "${aws_sesv2_email_identity.mail_domain.dkim_signing_attributes[0].tokens[count.index]}._domainkey.${local.mail_domain}"
  type    = "CNAME"
  ttl     = 600
  records = ["${aws_sesv2_email_identity.mail_domain.dkim_signing_attributes[0].tokens[count.index]}.dkim.amazonses.com"]
}

resource "aws_route53_record" "mail_mx" {
  zone_id = data.aws_route53_zone.mail.zone_id
  name    = local.mail_domain
  type    = "MX"
  ttl     = 600
  records = ["10 inbound-smtp.us-east-1.amazonaws.com"]
}

# The stored messages. AWS adds a random suffix after the prefix, because bucket names are global across every AWS
# account.
resource "aws_s3_bucket" "mail" {
  bucket_prefix = "${local.mail_name}-"
}

resource "aws_s3_bucket_public_access_block" "mail" {
  bucket = aws_s3_bucket.mail.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_lifecycle_configuration" "mail" {
  bucket = aws_s3_bucket.mail.id

  rule {
    id     = "delete-after-30-days"
    status = "Enabled"
    filter {}

    expiration {
      days = 30
    }
  }
}

# Only the forwarder's receipt rule can store a message.
resource "aws_s3_bucket_policy" "mail" {
  bucket = aws_s3_bucket.mail.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "SesStoresMessages"
        Effect    = "Allow"
        Principal = { Service = "ses.amazonaws.com" }
        Action    = "s3:PutObject"
        Resource  = "${aws_s3_bucket.mail.arn}/*"
        Condition = {
          StringEquals = {
            "AWS:SourceAccount" = data.aws_caller_identity.current.account_id
            "AWS:SourceArn"     = local.mail_receipt_rule_arn
          }
        }
      }
    ]
  })

  # S3 rejects a policy change while it still applies the public access block to the same bucket.
  depends_on = [aws_s3_bucket_public_access_block.mail]
}

resource "aws_iam_role" "mail_forwarder" {
  name = "${local.mail_name}-forwarder-role"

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

resource "aws_iam_role_policy_attachment" "mail_forwarder_logs" {
  role       = aws_iam_role.mail_forwarder.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

# The function reads the stored messages, and sends from todos.msemko.com to forward_to_email only. In the SES sandbox,
# SES checks the sending permission on the recipient's identity too.
resource "aws_iam_role_policy" "mail_forwarder" {
  name = "forward-mail"
  role = aws_iam_role.mail_forwarder.name

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "ReadStoredMessages"
        Effect   = "Allow"
        Action   = "s3:GetObject"
        Resource = "${aws_s3_bucket.mail.arn}/*"
      },
      {
        # The SES API v2's SendEmail with raw content needs both actions.
        Sid    = "SendToForwardAddress"
        Effect = "Allow"
        Action = ["ses:SendEmail", "ses:SendRawEmail"]
        Resource = [
          aws_sesv2_email_identity.mail_domain.arn,
          "arn:aws:ses:us-east-1:${data.aws_caller_identity.current.account_id}:identity/${var.forward_to_email}",
        ]
        # Outside the SES sandbox, the identities above don't limit the recipients, so this condition does.
        Condition = {
          "ForAllValues:StringEquals" = {
            "ses:Recipients" = [var.forward_to_email]
          }
        }
      }
    ]
  })
}

resource "aws_cloudwatch_log_group" "mail_forwarder" {
  name              = "/aws/lambda/${local.mail_name}-forwarder"
  retention_in_days = 14
}

# The two files of mail-forwarder/, with no build step: Lambda's Node.js runtime provides the AWS SDK.
data "archive_file" "mail_forwarder" {
  type        = "zip"
  source_dir  = "${path.module}/mail-forwarder"
  output_path = "${path.module}/dist/mail-forwarder.zip"
}

resource "aws_lambda_function" "mail_forwarder" {
  function_name = "${local.mail_name}-forwarder"
  role          = aws_iam_role.mail_forwarder.arn

  runtime       = "nodejs26.x"
  architectures = ["arm64"]
  handler       = "index.handler"
  filename      = data.archive_file.mail_forwarder.output_path
  code_sha256   = data.archive_file.mail_forwarder.output_base64sha256

  timeout     = 10
  memory_size = 128

  environment {
    variables = {
      MAIL_BUCKET      = aws_s3_bucket.mail.id
      FORWARD_TO_EMAIL = var.forward_to_email
    }
  }

  logging_config {
    log_format = "JSON"
    log_group  = aws_cloudwatch_log_group.mail_forwarder.name
  }
}

resource "aws_lambda_permission" "mail_forwarder_ses" {
  statement_id   = "AllowSesReceiptRule"
  action         = "lambda:InvokeFunction"
  function_name  = aws_lambda_function.mail_forwarder.function_name
  principal      = "ses.amazonaws.com"
  source_account = data.aws_caller_identity.current.account_id
  source_arn     = local.mail_receipt_rule_arn
}

resource "aws_ses_receipt_rule_set" "mail" {
  rule_set_name = local.mail_rule_set
}

resource "aws_ses_active_receipt_rule_set" "mail" {
  rule_set_name = aws_ses_receipt_rule_set.mail.rule_set_name
}

# The only rule: SES refuses mail to any other address at todos.msemko.com. scan_enabled gives the function the spam
# and virus verdicts. The S3 action stores each message under its SES message ID, and then the function starts.
resource "aws_ses_receipt_rule" "admin" {
  name          = local.mail_receipt_rule
  rule_set_name = aws_ses_receipt_rule_set.mail.rule_set_name
  recipients    = [local.mail_recipient]
  enabled       = true
  scan_enabled  = true

  s3_action {
    position    = 1
    bucket_name = aws_s3_bucket.mail.id
  }

  lambda_action {
    position        = 2
    function_arn    = aws_lambda_function.mail_forwarder.arn
    invocation_type = "Event"
  }

  depends_on = [aws_s3_bucket_policy.mail, aws_lambda_permission.mail_forwarder_ses]
}
