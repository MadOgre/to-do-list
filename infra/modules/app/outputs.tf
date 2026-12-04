output "api_url" {
  description = "The HTTP API's base URL"
  value       = aws_apigatewayv2_api.api.api_endpoint
}

output "site_url" {
  description = "The site's URL: its own domain when var.domain is set, otherwise its CloudFront URL"
  value       = local.has_domain ? "https://${var.domain.name}" : "https://${aws_cloudfront_distribution.site.domain_name}"
}

output "site_bucket_name" {
  description = "The private bucket that holds the built frontend"
  value       = aws_s3_bucket.site.bucket
}

output "site_distribution_id" {
  description = "The CloudFront distribution's ID, for the invalidation after an upload"
  value       = aws_cloudfront_distribution.site.id
}

output "cognito_domain" {
  description = "The user pool's domain, with https://, for VITE_COGNITO_DOMAIN"
  value       = "https://${aws_cognito_user_pool_domain.auth.domain}"
}

output "cognito_client_id" {
  description = "The app client's ID, for VITE_COGNITO_CLIENT_ID"
  value       = aws_cognito_user_pool_client.web.id
}

output "password_store_arn" {
  description = "The KeyValueStore's ARN, for the AWS CLI commands that put the Staging Password in. Null when basic_auth_enabled is off, because then there is no store"
  value       = one(aws_cloudfront_key_value_store.password[*].arn)
}
