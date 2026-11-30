# The site's own domain, only when var.domain is set: a certificate for it, and two records in the existing Route 53
# zone. Terraform only looks the zone up, so a terraform destroy never deletes the zone or its other records.

locals {
  has_domain = var.domain != null
  # The CNAME that ACM asks for. A certificate for one name has one.
  certificate_validation = local.has_domain ? one(aws_acm_certificate.site[0].domain_validation_options) : null
}

data "aws_route53_zone" "site" {
  count = local.has_domain ? 1 : 0

  name         = var.domain.zone_name
  private_zone = false
}

# CloudFront takes certificates only from us-east-1, the provider's region. create_before_destroy makes a new name
# create the new certificate first, move the distribution to it, and only then delete the old one, which ACM refuses to
# delete while the distribution still uses it.
resource "aws_acm_certificate" "site" {
  count = local.has_domain ? 1 : 0

  domain_name       = var.domain.name
  validation_method = "DNS"

  lifecycle {
    create_before_destroy = true
  }
}

# The CNAME that proves to ACM that this account owns the domain.
resource "aws_route53_record" "site_certificate_validation" {
  count = local.has_domain ? 1 : 0

  zone_id = data.aws_route53_zone.site[0].zone_id
  name    = local.certificate_validation.resource_record_name
  type    = local.certificate_validation.resource_record_type
  records = [local.certificate_validation.resource_record_value]
  ttl     = 300

  lifecycle {
    create_before_destroy = true
  }
}

# Creates nothing in AWS: it waits until ACM issues the certificate, because CloudFront rejects one that isn't issued.
resource "aws_acm_certificate_validation" "site" {
  count = local.has_domain ? 1 : 0

  certificate_arn         = aws_acm_certificate.site[0].arn
  validation_record_fqdns = [aws_route53_record.site_certificate_validation[0].fqdn]
}

resource "aws_route53_record" "site" {
  count = local.has_domain ? 1 : 0

  zone_id = data.aws_route53_zone.site[0].zone_id
  name    = var.domain.name
  type    = "A"

  alias {
    name                   = aws_cloudfront_distribution.site.domain_name
    zone_id                = aws_cloudfront_distribution.site.hosted_zone_id
    evaluate_target_health = false
  }

  lifecycle {
    create_before_destroy = true
  }
}
