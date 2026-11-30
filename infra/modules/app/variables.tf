variable "environment" {
  type        = string
  description = "The environment's name, such as dev. It goes into every resource's name."
}

variable "basic_auth_enabled" {
  type        = bool
  default     = true
  description = "Whether the CloudFront Function asks for the Staging Password. It never turns off the path rewrite."
}

variable "domain" {
  type = object({
    name      = string
    zone_name = string
  })
  default     = null
  description = "The site's own domain, such as todos-staging.msemko.com, in an existing Route 53 zone. Null keeps only the CloudFront URL."
}

variable "site_distribution_tags" {
  type        = map(string)
  default     = {}
  description = "Extra tags on the site's CloudFront distribution only, on top of the provider's default tags."
}
