# CloudFront stays pay-as-you-go, and the monthly budget alert is the only cost guard

Both distributions stay on CloudFront's pay-as-you-go pricing, with no WAF web ACL. AWS refused the Free flat-rate plan with "The following resources are not eligible for this subscription tier", and gave no reason. The project doesn't ask AWS Support again. The only guard on cost is the account's monthly budget of 10 USD (`infra/account/main.tf`), which emails an alert above 80% and above 100%. This replaces ADR 0016.

## Considered Options

- **The Free flat-rate plan with a WAF rate rule** (ADR 0016, not possible). AWS refused the plan.
- **A pay-as-you-go WAF web ACL** (rejected). About 6 USD a month for each distribution, which puts two distributions above the 10 USD monthly budget.

## Consequences

- Nothing caps CloudFront's bill. A flood of requests costs about 1 USD per million requests, with no limit. The developer accepts this risk for now.
- The budget alert is an email, not a stop. AWS updates the cost data only a few times a day, so the email can arrive hours after a flood starts.
- API Gateway's throttle (rate 10, burst 20, `infra/modules/app/main.tf`) still caps what Lambda and DynamoDB can cost.
- The Free plan's limits from ADR 0016 don't apply: a distribution may use custom cache policies, origin request policies, response headers policies and KeyValueStore.
- A planned follow-up feature turns the distributions off automatically when the budget alert fires (`docs/planning/observations.md`).
