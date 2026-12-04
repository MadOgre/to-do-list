# Spec review: ticket 11 (WAF and the Free flat-rate plan)

Base 767f235, commit f7c3a29. Rulings checked: none applies to ticket 11.

## Result

The code builds every "What to build" item of the ticket. No finding is `missing`, `wrong` or `scope-creep` in the code.

Checked against the ticket:

- "Each distribution gets a WAF web ACL (`aws_wafv2_web_acl`) with only the per-IP rate rule, and no AWS managed rule sets": `infra/modules/app/waf.tf:7-45` has one rule, a `rate_based_statement` with `limit = 300`, `evaluation_window_sec = 300` (5 minutes), `aggregate_key_type = "IP"` and the action `block` (WAF's default block answer is `403`). There are no managed rule groups. Both environments use the one module, so both distributions get the same rule.
- The web ACL is attached by `web_acl_id = aws_wafv2_web_acl.site.arn` at `infra/modules/app/site.tf:91`, with the scope `CLOUDFRONT`.
- "a subscription `aws_pricingplanmanager_subscription` with `plan_tier = "FREE"`": `waf.tf:50-58`.
- "Each new resource's name starts with the module's `local.prefix`": the web ACL is `${local.prefix}-site-acl`. The subscription has no name argument.
- Do-not items: there is no change to throttling, no new cache, origin request or response headers policy, no KeyValueStore, and no change to the budget.
- The infra routing map (`infra/CLAUDE.md:42-43`) and `docs/structure.md:659-662` describe the new file and resources.

## Findings

F1 | partial | new | - | ticket 11:39-41 (Acceptance criteria)

> "`terraform fmt -check`, `terraform validate` and `terraform plan -lock=false` pass for Staging and Production."
> "Rule 20, the WAF limit: in the AWS console, the web ACL shows the rate rule ... The plan shows "Free" on both distributions."
> "If AWS refused the plan, Notes record the refusal's message ..."

These criteria are not ticked, and the ticket's Notes record no plan output and no Staging deploy result. The ticket also says that two points stay unproven until the first subscription: the managed cache policies, and two plans on the shared apex domain. This is expected for a ticket in review before the deploy. But the ticket cannot close until the plan output, the Staging deploy (with the developer's yes) and the console check are recorded. The deploy must also prove that `resource_arns` accepts the distribution ARN together with the web ACL ARN (`waf.tf:54-57`).

No tests: the ticket's Testing acceptance criteria are "None" (rule 20 is "Verified another way"), so there is no scenario test or seam to check.
