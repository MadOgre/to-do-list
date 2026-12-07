variable "environment" {
  type        = string
  description = "The environment's name, such as dev. It goes into every resource's name."
}

variable "noindex_enabled" {
  type        = bool
  default     = false
  description = "Whether a second CloudFront Function adds x-robots-tag: noindex to every response with a status below 400, so that search engines stay out. CloudFront doesn't run the function on a status of 400 or higher."
}

variable "domain" {
  type = object({
    name      = string
    zone_name = string
  })
  default     = null
  description = "The site's own domain, such as todos-staging.msemko.com, in an existing Route 53 zone. Null keeps only the CloudFront URL, but Cognito needs the domain for its own, auth.<name>, so cognito.tf fails without one."
}

variable "site_distribution_tags" {
  type        = map(string)
  default     = {}
  description = "Extra tags on the site's CloudFront distribution only, on top of the provider's default tags."
}

variable "deletion_protection_enabled" {
  type        = bool
  default     = false
  description = "Whether DynamoDB refuses to delete the todos table, so that a terraform destroy fails at the table."
}

variable "point_in_time_recovery_enabled" {
  type        = bool
  default     = false
  description = "Whether DynamoDB keeps continuous backups of the todos table, to restore it to any second of the last 35 days."
}

variable "google_client_id" {
  type        = string
  description = "The client ID of the Environment's OAuth client in its own Google Cloud project, such as 123-abc.apps.googleusercontent.com. Not a secret: the client secret is in Parameter Store."
}

variable "localhost_sign_in_enabled" {
  type        = bool
  default     = false
  description = "Whether Cognito also sends the browser back to http://localhost:9000, so that pnpm dev signs in with this Environment's user pool."
}

variable "user_pool_deletion_protection_enabled" {
  type        = bool
  default     = false
  description = "Whether Cognito refuses to delete the user pool, so that a terraform destroy fails at the pool. A deleted pool loses every Owner (ADR 0015)."
}

variable "sign_in_allowlist_enabled" {
  type        = bool
  default     = false
  description = "Whether only the Google accounts on the Staging Allowlist (the StringList parameter /tdl-<environment>/sign-in-allowlist) can sign in. A Lambda function on the user pool's pre token generation trigger refuses every other account (sign-in-allowlist.tf)."
}
