# Round 3 questions: the design tree, continued

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

❓ **Q1** - **The Staging Password**: Should Staging drop the Staging Password and every part of it?

**Facts.** Round 2 settled that only the Google accounts on Staging's test list can sign in to Staging (round 2, Q6). The API refuses every request without a valid token (round 2, Q1). So a stranger can open Staging's Sign-in Page, but can't sign in, and can't read or change any Todo. Invariant 6 holds without the password.

The CloudFront Function (`infra/modules/app/cloudfront-site-gate.js`) does two jobs: the password check, and sending every page path without a dot to `index.html`. The second job must stay, because `/auth/callback` and `/privacy` need it. So the function stays, even if the password goes.

**What dropping the password removes:**

- the password check in `cloudfront-site-gate.js`, and its tests in `infra/tests/cloudfront-site-gate.test.ts`
- the KeyValueStore `aws_cloudfront_key_value_store.password` (`infra/modules/app/site.tf`)
- the variable `basic_auth_enabled` (`infra/modules/app/variables.tf`, `infra/envs/staging/main.tf`, `infra/envs/prod/main.tf`)
- the output `password_store_arn` (`infra/modules/app/outputs.tf`, `infra/envs/staging/main.tf`)
- the password commands in `docs/local-development.md`
- the term **Staging Password** in `GLOSSARY.md`
- ADR 0004. A new ADR replaces it. ADRs 0005, 0006 and 0007 mention the password, and keep their text as history.

The `Authorization` header conflict then disappears.

**What the password would still do:** hide the React front end's files from strangers, and keep search engines out. A response header, `X-Robots-Tag: noindex`, keeps search engines out without a password. CloudFront adds it to every Staging response.

- **A. Drop the password and every part of it. Staging answers with `X-Robots-Tag: noindex`.**
- **B. Drop the password and every part of it, with no `noindex` header.**
- **C. Keep the password on the pages only.** The CloudFront Function skips the check for `/api/*`, so the access token can use the `Authorization` header there.
- **D. Keep the password everywhere.** The React front end sends the access token in another header, such as `X-Access-Token`. API Gateway's JWT authorizer then reads that header.

📏 **Scope:** A and B remove code and resources. C and D keep them and add special cases.

➡️ A.

**Answer:**
A

---

❓ **Q2** - **The throttling values**: Should the throttling stay at rate 10 and burst 20 (`aws_apigatewayv2_stage.default` in `infra/modules/app/main.tf`)?

You asked for values that keep the costs under 10 USD a month, and that allow real Production use. The facts below show that the current values already fit real use, and that no value keeps a deliberate flood under 10 USD.

**What the two numbers mean.** The rate is the number of API requests per second that API Gateway accepts, for all Users together, over time. The burst is how many requests may arrive at the same moment. API Gateway answers each request above the limits with `429 Too Many Requests`.

**Real use.** Loading the to-do screen sends one request. Each change sends two: the change, and the list's reload. A busy User sends a few hundred requests a day. Rate 10 allows 864,000 requests a day, enough for thousands of busy Users.

**The cost of a request.** These are Claude's estimates from AWS's list prices for `us-east-1`. Check the pricing pages before you rely on them.

| Part | Price per million API requests | Free each month |
| --- | --- | --- |
| CloudFront | about 1.00 USD | 10 million requests |
| API Gateway (HTTP API) | 1.00 USD | none after the first 12 months |
| Lambda (512 MB, arm64, about 50 ms) | about 0.50 USD | 1 million requests and 400,000 GB-seconds |
| DynamoDB (on demand) | about 0.15 to 0.65 USD | none |

So the first few million requests a month cost about 1.20 to 1.70 USD per million. 10 USD buys roughly 6 to 8 million requests a month, an average of about 2 to 3 requests per second.

**A deliberate flood.** A flood at rate 10 for a whole month is about 26 million requests, which costs far more than 10 USD. A higher rate makes a flood cost more, faster. No rate that allows real use also keeps a month-long flood under 10 USD. The monthly budget's email alerts (`infra/account/`) are the backstop: they tell you to act. Limits per IP address need AWS WAF. Bought on its own, WAF costs at least about 6 USD a month for each distribution. The CloudFront Free flat-rate plan includes WAF at no cost (Q5).

- **A. Keep rate 10 and burst 20.** They already fit real use, and they make a flood cost the least.
- **B. Rate 20 and burst 40.**
- **C. Other values, which you write in your answer.**

➡️ A.

**Answer:**
A

---

❓ **Q3** - **The email forwarder for `admin@todos.msemko.com`**: Should the SES email forwarder become its own small follow-up feature?

Round 2, Q12 asks for `admin@todos.msemko.com` as an SES forwarder in Terraform, to your Gmail address.

**What SES forwarding needs.** SES can receive mail, but it can't forward mail by itself:

1. An MX record sends mail for `todos.msemko.com` to SES.
2. SES verifies `todos.msemko.com` as its own domain, with DKIM records in Route 53.
3. A receipt rule stores each message for `admin@` in an S3 bucket, and starts a small Lambda function.
4. The Lambda function rewrites the sender, and sends the message on to your Gmail address through SES.
5. SES starts in its "sandbox", where it sends only to addresses that you verify. You verify your Gmail address once, by clicking a link.

One account and one region can have only one active SES receipt rule set. Staging and Production share the account and the region. So the forwarder belongs in `infra/account/`, which you apply from your laptop (ADR 0011), not in each Environment.

📏 **Scope:** Option A adds about eight AWS resources, a Lambda function with its own code and tests, and a new service in the account configuration.
   **Now:** the privacy policy can show `admin@todos.msemko.com` from the first deploy. The feature grows by a separate concern, email, that the sign-in doesn't need.
   **Follow-up:** the sign-in ships sooner. Until the follow-up, the privacy policy shows your Gmail address. The follow-up then changes one line of the policy. Nothing else needs to change later.

- **A. Build the forwarder in this feature.**
- **B. Defer the forwarder to its own follow-up feature. Until then, the privacy policy shows your Gmail address.**
- **C. Use a third-party forwarding service, such as ImprovMX, in this feature.** Terraform adds only its MX and SPF records to Route 53. No SES, S3 or Lambda function.

➡️ B.

**Answer:**
A

---

❓ **Q4** - **The Seed's Owner**: Should the Seed write the Demo Todos under an owner ID that the root `.env` names?

**Today**, `pnpm db:reset` deletes the local todos table, creates it again, and the Seed (`api/dev/seeds/todos.ts`) writes the six Demo Todos under `"demo-owner"`. `pnpm seed:staging` (`api/dev/seed-staging.ts`) writes the same Todos to Staging's table, under `"demo-owner"` too.

**After round 2**, you sign in locally as your own Staging User (round 2, Q4). Your `sub` isn't `"demo-owner"`, so after a reset, your list is empty.

**The proposal:**

1. You sign in locally once, and copy your Staging `sub`, from the Cognito console's Users page.
2. You put it in the root `.env`, as a new setting such as `SEED_OWNER_ID=7c1e9a52-…`. The root `.env` already holds `DATABASE`.
3. `pnpm db:reset` and `pnpm seed:staging` write the Demo Todos under that `sub`. After a reset, you sign in and see the Demo Todos as your own, as today.
4. Without the setting, both write under `"demo-owner"`, as today.

The e2e run doesn't change: each test empties the e2e User's list first.

- **A. Yes, as proposed.**
- **B. The Seed always writes under `"demo-owner"`.** After a reset, your local list is empty.

➡️ A.

**Answer:**
A

---

❓ **Q5** - **Flood protection with the CloudFront flat-rate plan**: Should the CloudFront Free flat-rate plan, with a WAF per-IP rate limit, become its own follow-up feature?

**Today, a flood of requests has no cost limit.** These are Claude's estimates from AWS's list prices:

- **CloudFront** charges about 1 USD per million requests after the first 10 million each month, with no limit.
- **Behind the throttle** (rate 10, Q2), API Gateway, Lambda, DynamoDB and the logs cost at most about 70 USD a month.
- **API Gateway's `429` answers:** AWS's docs don't say whether AWS bills them. Assume that it does, at about 1 USD per million, with no limit.

**What the Free plan gives, from AWS's documentation** ([flat-rate plans](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/flat-rate-pricing-plan.html)):

1. **0 USD a month, and no overage charges.** The allowance is 1 million requests and 100 GB a month. Above the allowance, nothing is blocked. If the excess continues for 2 to 3 months or more, CloudFront may serve the site from fewer or more distant edge locations.
2. **AWS WAF is included,** with up to 5 rules. "IP-based rate limiting" is one of the Free plan's features: WAF blocks an IP address that sends too many requests in a time window.
3. **A request that WAF blocks never reaches API Gateway,** and "requests blocked by AWS WAF never count against your usage allowance".

**Claude checked the project's distribution against the Free plan** (`aws_cloudfront_distribution.site` in `infra/modules/app/site.tf`):

| What the distribution uses | On the Free plan? | Source |
| --- | --- | --- |
| The `/api/*` behavior with the API Gateway origin | Yes: the plan supports "dynamic, and non-cacheable applications", and names API Gateway as an origin | AWS docs |
| `Managed-AllViewerExceptHostHeader` (the origin request policy of `/api/*`) | Yes: "Default origin request rules", with AWS managed origin request policies | AWS docs |
| `Managed-CachingOptimized` and `Managed-CachingDisabled` | Yes, by a developer's report with the same setup: an API Gateway origin, `CachingDisabled` and `AllViewerExceptHostHeader`. Only custom cache policies need the Business plan. AWS's table names only "Default caching rules" for Free | [developer's PR](https://github.com/jonwein/parksafe-legal/pull/4) |
| The CloudFront Function with the path rewrites | Yes: "Serverless edge compute" is on Free. Each distribution has its own function, and the plan requires that | AWS docs |
| The KeyValueStore of the Staging Password | **No.** KeyValueStore needs the Pro plan (15 USD a month). Q1 A removes it | AWS docs |
| Origin Access Control for the bucket, the ACM certificate, 2 cache behaviors (5 allowed) | Yes | AWS docs |
| Legacy cache settings (`forwarded_values`) | Not used, so no problem | `site.tf` |
| Your AWS account | Eligible: no Free Tier plan, only "Always Free" offers (checked on 2026-12-02) | AWS CLI |
| Terraform | Supported: the resource `aws_pricingplanmanager_subscription` came in AWS provider 6.69.0. The project uses 6.73.0 | [provider docs](https://github.com/hashicorp/terraform-provider-aws/pull/49235) |

So the plan doesn't change how CloudFront sends `/api/*` requests to API Gateway.

**What the follow-up would add:**

1. A WAF web ACL for each distribution, with one rate-based rule for each IP address. Terraform creates it (`aws_wafv2_web_acl`) and attaches it to the distribution.
2. The subscription: `aws_pricingplanmanager_subscription` with `plan_tier = "FREE"`, the distribution and the web ACL.
3. The services `wafv2` and `pricingplanmanager` in the deploy roles' policy (`local.deploy_policy` in `infra/account/main.tf`).

**Limits that come with the plan:**

- **A blocked person sees a plain `403`.** A custom WAF response needs the Pro plan. The rate limit must sit far above real use, so that only floods hit it.
- **The plan forbids custom response headers policies.** Q1 A adds `X-Robots-Tag: noindex` to Staging. On the Free plan, that header must come from a second CloudFront Function (viewer response) or a `<meta name="robots">` tag, not from a response headers policy.
- **While the plan covers a distribution, AWS blocks removing its web ACL and deleting the distribution.** Canceling a Free subscription takes effect at once, so you can undo the plan quickly.
- **No CloudFront access logs on the Free plan.** The project doesn't use them today.

**Two points stay unproven until the first subscription:**

- AWS's table doesn't name the managed cache policies. The evidence is the developer's report above.
- Staging (`todos-staging.msemko.com`) and Production (`todos.msemko.com`) share the apex domain `msemko.com`. Each plan allows "up to one apex (root) domain". The docs don't say whether two plans can share one apex.

If either point fails, AWS refuses the subscription with a `ValidationException`, and nothing changes. The follow-up subscribes Staging first, so a refusal shows up there.

**Without the plan:** a WAF web ACL with a rate rule costs about 6 USD a month for each distribution. Two distributions cost about 12 USD a month, which is above your 10 USD monthly limit.

📏 **Scope:** Option B adds a WAF web ACL and a plan subscription for each distribution, and two services in the deploy roles' policy.
   **Now:** the cost ceiling comes with the first deploy of the sign-in. The feature grows by a separate concern. A refusal on one of the two unproven points would hold up the sign-in's release.
   **Follow-up:** the sign-in ships sooner. Until the follow-up, a flood has no cost limit, as today. The follow-up adds the plan and the rule without changes to the sign-in. Dropping the Staging Password in this feature (Q1) removes the main blocker for the follow-up.

- **A. Defer the flat-rate plan and the WAF rule to their own follow-up feature, right after this one.**
- **B. Add the Free flat-rate plan and a WAF per-IP rate limit to both distributions in this feature.**
- **C. Neither now nor later. The budget alerts stay the only protection.**

➡️ A.

**Answer:**
B

---
