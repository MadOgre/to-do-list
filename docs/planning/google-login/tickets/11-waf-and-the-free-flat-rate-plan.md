# 11 - WAF and the Free flat-rate plan

**Status:** done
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

- [x] `terraform fmt -check`, `terraform validate` and `terraform plan -lock=false` pass for Staging and Production.
- [ ] **Rule 20, the WAF limit:** in the AWS console, the web ACL shows the rate rule with the limit 300 and the window of 5 minutes. The plan shows "Free" on both distributions. Verified by a manual check, because a test flood would cost money and lock out the developer's address. Not met: AWS refused the plan (ruling 11).
- [x] If AWS refused the plan, Notes record the refusal's message, and the feature has no subscription and no web ACL.
- [ ] The infra routing map describes the web ACL and the plan. Not applicable: the feature has no web ACL and no plan (ruling 11).
- [ ] `docs/structure.md` lists each new file. Not applicable: the ticket leaves no new file (ruling 11).
- [x] The commit checks in `docs/agents/verification.md` pass.

## Notes

- Base: 6b2e36f79705ed44483650020d145f844e3f6b97
- Build: `f7c3a29`. `terraform fmt`, `terraform validate` and both plans pass. Staging: 2 to add, 2 to change. Production: 11 to add, 8 to change, mostly from tickets 09 and 10.
- Builder's choice: the subscription holds the distribution and the web ACL, not the `msemko.com` zone. The zone is optional, and a zone in the subscription would protect the shared apex zone from deletion.
- Review (round 0, `reviews/11/`): Standards 1 `judgment` (`follows-local-legacy`). Spec 1 `partial`.
- Spec F1: the deploy and the rule 20 console check aren't done yet. The Staging deploy and the developer's check settle F1, with no code fix.
- Out of scope: Standards F1 (long reasoning comments in `waf.tf`), added to `docs/planning/observations.md`.
- Staging deploy (2026-12-03): the apply created the web ACL (`8eb0b19c-7e4a-4c11-af75-ec14ced56029`), attached the web ACL to the distribution `E1C3S58M7P1UN` and updated `viewer_response`. Then AWS refused the subscription, and the frontend upload didn't run. The refusal's message: `ValidationException: The following resources are not eligible for this subscription tier: arn:aws:cloudfront::491043015123:distribution/E1C3S58M7P1UN.` AWS gave no reason. The web ACL now costs about 6 USD a month at the normal WAF price.
- Resolution (2026-12-03): the developer chose to remove the web ACL and the subscription from the feature now, as the spec's refusal rule says. The developer opens an AWS Support case to learn why the distribution isn't eligible. The plan becomes a follow-up feature.
- Removal (2026-12-03): `6a88307` removed `waf.tf`, `web_acl_id` and the two doc entries. With the developer's yes, `pnpm deploy:staging` removed the web ACL from the distribution and deleted the web ACL (0 added, 1 changed, 1 destroyed), and the frontend upload ran. Staging answers `200` with `x-robots-tag: noindex`.
- Close (2026-12-03): the squash leaves no code change, so the ticket's commit holds only the records. 0 blocking findings fixed. 0 accepted findings. 1 finding deferred (Standards F1, now moot, because `waf.tf` is gone). The follow-up feature is in `docs/planning/observations.md`.
- For the next builder: the deploy roles keep `wafv2` and `pricingplanmanager` from ticket 09. Production's plan carries no WAF change.
