# 11 - WAF and the Free flat-rate plan

**Status:** todo
**Blocked by:** 10
**Model:** opus
**Skills:** None
**Pattern:** first of its kind, confirmed by the spec's Prior Art: the WAF web ACL and the plan go in one new file such as `infra/modules/app/waf.tf`. For the module's style, copy the resource names with `local.prefix` and the tags in `infra/modules/app/site.tf`.

## What to build

A flood from one IP address costs nothing.

- Each distribution gets a WAF web ACL (`aws_wafv2_web_acl`) with only the per-IP rate rule, and no AWS managed rule sets. WAF blocks an IP address that sends more than 300 requests in 5 minutes, counted over every request to the distribution. WAF answers `403 Forbidden` until the address's count falls below the limit. Both distributions have the same rule.
- Each distribution gets a subscription `aws_pricingplanmanager_subscription` with `plan_tier = "FREE"`.
- Each new resource's name starts with the module's `local.prefix`, such as `tdl-staging-site-acl`.
- The first deploy with the plan goes to Staging. Two points stay unproven until the first subscription: the managed cache policies, and two plans that share the apex domain `msemko.com`.
- If AWS refuses the Free plan for a distribution, remove the subscription and the web ACL from the feature. Record the refusal's message in Notes. The plan becomes a follow-up feature.

The deploy roles already have `wafv2` and `pricingplanmanager` (ticket 09's change). Each deploy waits for the developer's yes.

## Seam under test

None in code. The spec's "Verified another way" covers rule 20. `terraform validate` and `terraform plan -lock=false` check the configuration before the deploy.

## Do not

- Don't add AWS's "Core rule set" or any other managed rule set (Rejected Alternatives: it can block Todo titles that contain code).
- Don't change the throttling (Rejected Alternatives). The throttling stays at rate 10 and burst 20 (Invariant 9).
- Cost (ADR 0016): the web ACLs exist only with the Free flat-rate plan. A web ACL without the plan costs about 6 USD a month for each distribution, above the 10 USD monthly limit for two.
- Free plan limits (ADR 0016): no custom cache policy, no custom origin request policy, no custom response headers policy and no KeyValueStore.
- The monthly cost budget of 10 USD and its alerts stay (Invariant 11).

## Testing acceptance criteria

None: rule 20 is "Verified another way". The manual check is in Acceptance criteria.

## Acceptance criteria

- [ ] `terraform fmt -check`, `terraform validate` and `terraform plan -lock=false` pass for Staging and Production.
- [ ] **Rule 20, the WAF limit:** in the AWS console, the web ACL shows the rate rule with the limit 300 and the window of 5 minutes. The plan shows "Free" on both distributions. Verified by a manual check, because a test flood would cost money and lock out the developer's address.
- [ ] If AWS refused the plan, Notes record the refusal's message, and the feature has no subscription and no web ACL.
- [ ] The infra routing map describes the web ACL and the plan.
- [ ] `docs/structure.md` lists each new file.
- [ ] The commit checks in `docs/agents/verification.md` pass.

## Notes

(Empty. `/forge:implement` adds notes here.)
