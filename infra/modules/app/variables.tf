variable "environment" {
  type        = string
  description = "The environment's name, such as dev. It goes into every resource's name."
}

variable "basic_auth_enabled" {
  type        = bool
  default     = true
  description = "Whether the CloudFront Function asks for the Staging Password. It never turns off the path rewrite."
}
