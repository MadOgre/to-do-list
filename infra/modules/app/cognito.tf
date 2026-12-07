# The sign-in: one Cognito user pool with Google as its only identity provider, the app client that the React front end
# uses, and the pool's own domain, auth.<var.domain.name>, with its certificate and its records. API Gateway's JWT
# authorizer in main.tf checks the access tokens of this pool and this client.
#
# Owner safety (ADR 0015): each Todo's owner_id is a User's sub in this pool, so a replaced pool loses every Owner. Some
# pool settings force a replacement when they change, such as username_attributes, alias_attributes and schema. This
# file sets none of them. A change that forces Terraform to replace the pool needs a migration plan first.

locals {
  auth_domain = "auth.${var.domain.name}"
  # The addresses of the React front end that Cognito may send the browser back to. Vite's dev server always listens on
  # port 9000 (frontend/vite.config.ts).
  sign_in_origins = concat(
    ["https://${var.domain.name}"],
    var.localhost_sign_in_enabled ? ["http://localhost:9000"] : [],
  )
  # The CNAME that ACM asks for. A certificate for one name has one.
  auth_certificate_validation = one(aws_acm_certificate.auth.domain_validation_options)
}

resource "aws_cognito_user_pool" "users" {
  name                = "${local.prefix}-users"
  deletion_protection = var.user_pool_deletion_protection_enabled ? "ACTIVE" : "INACTIVE"

  # Nobody signs up with an email and a password. A Google sign-in still creates its User.
  admin_create_user_config {
    allow_admin_create_user_only = true
  }

  # The Staging Allowlist check (sign-in-allowlist.tf), only where sign_in_allowlist_enabled is on. A change here
  # updates the pool in place.
  dynamic "lambda_config" {
    for_each = var.sign_in_allowlist_enabled ? [1] : []

    content {
      pre_token_generation_config {
        lambda_arn     = aws_lambda_function.sign_in_allowlist[0].arn
        lambda_version = "V1_0"
      }
    }
  }
}

# The developer puts the secret in by hand, once per Environment (docs/sign-in-setup.md, step 2), so it never reaches
# git. Terraform reads it at each plan, and keeps it in the encrypted state in S3.
data "aws_ssm_parameter" "google_client_secret" {
  name            = "/${local.prefix}/google-client-secret"
  with_decryption = true
}

resource "aws_cognito_identity_provider" "google" {
  user_pool_id  = aws_cognito_user_pool.users.id
  provider_name = "Google"
  provider_type = "Google"

  # Cognito fills the last six keys itself when they are missing, so Terraform would show a change at every plan. They
  # hold the values that Cognito fills for Google.
  provider_details = {
    client_id                     = var.google_client_id
    client_secret                 = data.aws_ssm_parameter.google_client_secret.value
    authorize_scopes              = "openid email profile"
    attributes_url                = "https://people.googleapis.com/v1/people/me?personFields="
    attributes_url_add_attributes = "true"
    authorize_url                 = "https://accounts.google.com/o/oauth2/v2/auth"
    oidc_issuer                   = "https://accounts.google.com"
    token_request_method          = "POST"
    token_url                     = "https://www.googleapis.com/oauth2/v4/token"
  }

  # Cognito's own attribute on the left, Google's on the right. Cognito adds username = sub itself, so it is here for
  # the same reason as the keys above.
  attribute_mapping = {
    email    = "email"
    name     = "name"
    username = "sub"
  }
}

# The React front end's client: public, with no secret, because the browser can't keep one. The sign-in uses the code
# grant with PKCE.
resource "aws_cognito_user_pool_client" "web" {
  name         = "${local.prefix}-web"
  user_pool_id = aws_cognito_user_pool.users.id

  generate_secret                      = false
  supported_identity_providers         = [aws_cognito_identity_provider.google.provider_name]
  allowed_oauth_flows_user_pool_client = true
  allowed_oauth_flows                  = ["code"]
  allowed_oauth_scopes                 = ["openid", "email", "profile"]
  callback_urls                        = [for origin in local.sign_in_origins : "${origin}/auth/callback"]
  logout_urls                          = [for origin in local.sign_in_origins : "${origin}/sign-in"]

  # Only the renewal with the refresh token. No flow signs in with a password.
  explicit_auth_flows = ["ALLOW_REFRESH_TOKEN_AUTH"]
  # "Sign out" revokes the refresh token at /oauth2/revoke.
  enable_token_revocation = true

  # Cognito's defaults, written out.
  access_token_validity  = 60
  id_token_validity      = 60
  refresh_token_validity = 30
  token_validity_units {
    access_token  = "minutes"
    id_token      = "minutes"
    refresh_token = "days"
  }
}

# Cognito serves its domain through CloudFront, so the certificate comes from us-east-1, the provider's region.
# create_before_destroy for the same reason as the site's certificate in domain.tf.
resource "aws_acm_certificate" "auth" {
  domain_name       = local.auth_domain
  validation_method = "DNS"

  lifecycle {
    create_before_destroy = true
  }
}

resource "aws_route53_record" "auth_certificate_validation" {
  zone_id = data.aws_route53_zone.site[0].zone_id
  name    = local.auth_certificate_validation.resource_record_name
  type    = local.auth_certificate_validation.resource_record_type
  records = [local.auth_certificate_validation.resource_record_value]
  ttl     = 300

  lifecycle {
    create_before_destroy = true
  }
}

resource "aws_acm_certificate_validation" "auth" {
  certificate_arn         = aws_acm_certificate.auth.arn
  validation_record_fqdns = [aws_route53_record.auth_certificate_validation.fqdn]
}

resource "aws_cognito_user_pool_domain" "auth" {
  domain          = local.auth_domain
  user_pool_id    = aws_cognito_user_pool.users.id
  certificate_arn = aws_acm_certificate_validation.auth.certificate_arn
  # Managed login, not the classic hosted UI: only managed login passes prompt=select_account on to Google, so that
  # Google shows its account chooser after "Sign out". The sign-in goes straight to Google, so no Cognito sign-in page
  # shows; the branding below styles Cognito's remaining pages, such as its error page.
  managed_login_version = 2

  # Cognito refuses a custom domain whose parent domain has no A record.
  depends_on = [aws_route53_record.site]
}

# Managed login needs a branding for the app client. Cognito's own default style is enough.
resource "aws_cognito_managed_login_branding" "web" {
  user_pool_id                = aws_cognito_user_pool.users.id
  client_id                   = aws_cognito_user_pool_client.web.id
  use_cognito_provided_values = true
}

resource "aws_route53_record" "auth" {
  zone_id = data.aws_route53_zone.site[0].zone_id
  name    = local.auth_domain
  type    = "A"

  alias {
    name                   = aws_cognito_user_pool_domain.auth.cloudfront_distribution
    zone_id                = aws_cognito_user_pool_domain.auth.cloudfront_distribution_zone_id
    evaluate_target_health = false
  }
}
