# Both distributions use the CloudFront Free flat-rate plan with a WAF rate rule

Superseded by ADR 0017.

Terraform subscribes each distribution to the CloudFront Free flat-rate plan (`aws_pricingplanmanager_subscription`). Each distribution has a WAF web ACL that blocks an IP address above 300 requests in 5 minutes. The plan costs nothing and bills no overage, so a flood can't run up CloudFront's per-request charges. Requests that WAF blocks never reach API Gateway. Behind WAF, API Gateway's throttle (rate 10, burst 20) caps what Lambda and DynamoDB can cost.

## Considered Options

- **Pay-as-you-go with no WAF** (rejected). CloudFront charges about 1 USD per million requests with no limit, so a flood has no cost ceiling.
- **A pay-as-you-go WAF web ACL** (rejected). About 6 USD a month for each distribution, which puts two distributions above the 10 USD monthly budget.
- **AWS's managed rule sets** (rejected). The "Core rule set" can block Todo titles that contain code, such as `<script>`, and the Free plan has no WAF request logs to show why.

## Consequences

- The Free plan forbids custom cache policies, custom origin request policies, custom response headers policies and KeyValueStore. A distribution change that needs one of them also needs another plan: Pro (15 USD a month) or pay-as-you-go.
- AWS blocks removing the web ACL and deleting the distribution while the plan covers it. Canceling a Free subscription takes effect at once.
- A blocked person gets a plain `403`. A custom WAF response needs the Pro plan.
- Above the allowance of 1 million requests and 100 GB a month, CloudFront bills nothing more. After 2 to 3 months of sustained excess, CloudFront may serve the site more slowly.
