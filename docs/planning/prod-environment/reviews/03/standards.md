# Standards review, ticket 03

Hard findings: none. The diff follows CODING_STANDARDS.md section 10. The comments explain why, and the docs match the code. No ADR is contradicted.

## S1 (judgment, new): Clever Code
`infra/modules/app/outputs.tf:23`, `output "password_store_arn"`: `one(aws_cloudfront_key_value_store.password[*].arn)`.
The same splat idiom appears in `site.tf` (`key_value_store_associations = aws_cloudfront_key_value_store.password[*].arn`). A developer new to Terraform must read the `one()` plus splat pair twice.
Recommendation: leave it. The plain alternative is `var.basic_auth_enabled ? aws_cloudfront_key_value_store.password[0].arn : null`. It repeats the condition and is no clearer. The description already explains the null.
