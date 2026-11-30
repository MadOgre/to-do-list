# The site: a private bucket with the built frontend, and one CloudFront distribution in front of it. A CloudFront
# Function on every request checks the Staging Password from a KeyValueStore when basic_auth_enabled is on, and sends
# page paths to index.html.
# pnpm deploy:staging uploads the frontend with bin/upload-frontend.sh, not with Terraform.

# AWS adds a random suffix after the prefix, because bucket names are global across every AWS account.
resource "aws_s3_bucket" "site" {
  bucket_prefix = "${local.prefix}-site-"
}

resource "aws_s3_bucket_public_access_block" "site" {
  bucket = aws_s3_bucket.site.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# Origin Access Control: CloudFront signs each request to the bucket, so the bucket policy can let only this
# distribution in.
resource "aws_cloudfront_origin_access_control" "site" {
  name                              = "${local.prefix}-site"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

# Only s3:GetObject, and no s3:ListBucket, so a missing file gets 403 from the bucket, not 404.
resource "aws_s3_bucket_policy" "site" {
  bucket = aws_s3_bucket.site.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "ReadObjectsFromThisDistributionOnly"
        Effect    = "Allow"
        Principal = { Service = "cloudfront.amazonaws.com" }
        Action    = "s3:GetObject"
        Resource  = "${aws_s3_bucket.site.arn}/*"
        Condition = {
          StringEquals = { "AWS:SourceArn" = aws_cloudfront_distribution.site.arn }
        }
      }
    ]
  })

  # S3 rejects a policy change while it still applies the public access block to the same bucket.
  depends_on = [aws_s3_bucket_public_access_block.site]
}

# Holds the Staging Password under the key password. Terraform creates the store empty, and never writes or reads the
# password: the developer puts it in with the AWS CLI (docs/local-development.md).
# The store exists only where the password check is on, so basic_auth_enabled controls the check and its store together.
# Without the check, the function never reads a store, and an empty one has no purpose.
resource "aws_cloudfront_key_value_store" "password" {
  count = var.basic_auth_enabled ? 1 : 0

  name    = "${local.prefix}-password"
  comment = "The Staging Password, under the key password"
}

# Keeps the store that existed before the count, so Terraform moves it in the state instead of replacing it.
moved {
  from = aws_cloudfront_key_value_store.password
  to   = aws_cloudfront_key_value_store.password[0]
}

resource "aws_cloudfront_function" "viewer_request" {
  name    = "${local.prefix}-viewer-request"
  runtime = "cloudfront-js-2.0"
  publish = true
  # The function's test fills the same placeholder the same way.
  code = templatefile("${path.module}/../../../api/cloudfront-function/viewer-request.js", {
    basic_auth_enabled = var.basic_auth_enabled
  })
  # The function calls cf.kvs() with no ID, so it reads the one store associated here, if any.
  key_value_store_associations = aws_cloudfront_key_value_store.password[*].arn
}

data "aws_cloudfront_cache_policy" "caching_optimized" {
  name = "Managed-CachingOptimized"
}

# The two managed policies of the /api/* behavior: no caching, and every viewer header except Host, so that API Gateway
# gets its own host name. Both forward the query string.
data "aws_cloudfront_cache_policy" "caching_disabled" {
  name = "Managed-CachingDisabled"
}

data "aws_cloudfront_origin_request_policy" "all_viewer_except_host_header" {
  name = "Managed-AllViewerExceptHostHeader"
}

# The distribution has no custom error response: one would turn the API's own 404 into index.html.
resource "aws_cloudfront_distribution" "site" {
  enabled             = true
  comment             = "${local.prefix}-site"
  default_root_object = "index.html"
  price_class         = "PriceClass_100"
  aliases             = local.has_domain ? [var.domain.name] : []

  origin {
    origin_id                = "site-bucket"
    domain_name              = aws_s3_bucket.site.bucket_regional_domain_name
    origin_access_control_id = aws_cloudfront_origin_access_control.site.id
  }

  # The API's own domain, without the https:// of api_endpoint. The origin has no path, because the API uses the
  # $default stage.
  origin {
    origin_id   = "api"
    domain_name = replace(aws_apigatewayv2_api.api.api_endpoint, "https://", "")

    custom_origin_config {
      http_port              = 80
      https_port             = 443
      origin_protocol_policy = "https-only"
      origin_ssl_protocols   = ["TLSv1.2"]
    }
  }

  default_cache_behavior {
    target_origin_id = "site-bucket"
    allowed_methods  = ["GET", "HEAD"]
    cached_methods   = ["GET", "HEAD"]
    cache_policy_id  = data.aws_cloudfront_cache_policy.caching_optimized.id
    # CloudFront answers http:// with a 301 before the function runs, so the browser sends the Staging Password only
    # over HTTPS.
    viewer_protocol_policy = "redirect-to-https"

    function_association {
      event_type   = "viewer-request"
      function_arn = aws_cloudfront_function.viewer_request.arn
    }
  }

  # Every method, no caching. The same function runs here, so /api/* asks for the Staging Password too.
  ordered_cache_behavior {
    path_pattern             = "/api/*"
    target_origin_id         = "api"
    allowed_methods          = ["GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"]
    cached_methods           = ["GET", "HEAD"]
    cache_policy_id          = data.aws_cloudfront_cache_policy.caching_disabled.id
    origin_request_policy_id = data.aws_cloudfront_origin_request_policy.all_viewer_except_host_header.id
    viewer_protocol_policy   = "redirect-to-https"

    function_association {
      event_type   = "viewer-request"
      function_arn = aws_cloudfront_function.viewer_request.arn
    }
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  # With a domain, its certificate, served by SNI only, which costs nothing. Without one, CloudFront's default
  # certificate, for the CloudFront URL only, which always allows TLSv1. The CloudFront URL works in both cases.
  viewer_certificate {
    cloudfront_default_certificate = !local.has_domain
    acm_certificate_arn            = local.has_domain ? aws_acm_certificate_validation.site[0].certificate_arn : null
    ssl_support_method             = local.has_domain ? "sni-only" : null
    minimum_protocol_version       = local.has_domain ? "TLSv1.2_2021" : "TLSv1"
  }
  tags = var.site_distribution_tags
}
