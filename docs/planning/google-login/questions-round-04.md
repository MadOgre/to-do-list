# Round 4 questions: the design tree, continued

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

Round 3 put the flat-rate plan and the email forwarder into this feature. These questions settle their details.

❓ **Q1** - **The `noindex` header on the Free plan**: Should a second CloudFront Function on Staging's distribution add `X-Robots-Tag: noindex` to every response?

Round 3, Q1 chose `X-Robots-Tag: noindex` for Staging. The usual way to add a response header is a custom response headers policy. The Free flat-rate plan forbids custom response headers policies ("Custom response header rules" need the Business plan).

The existing function `cloudfront-site-gate.js` runs at viewer request: it sees the request before CloudFront fetches the file, so it can't change the response. A function that adds a response header must run at viewer response. CloudFront Functions are part of the Free plan, at no cost.

Each Environment builds the React front end separately (ADR 0010: Promote builds Staging's commit again). So a build setting can also differ between Staging and Production.

- **A. A second CloudFront Function, only on Staging's distribution, runs at viewer response and adds `X-Robots-Tag: noindex`.** It covers every response: the pages, the files and `/api/*`.
- **B. A `<meta name="robots" content="noindex">` tag in `index.html`, only in Staging's build.** It covers the pages, not the files. The files are useless to a search engine anyway.
- **C. A `robots.txt` with `Disallow: /`, only in Staging's upload.** Search engines don't crawl Staging, but they can still list its address if another site links to it.
- **D. No `noindex` at all.** Search engines can index Staging's Sign-in Page.

➡️ A. It is the header that you chose, and it needs no difference between the two builds.

**Answer:**
A

---

❓ **Q2** - **The WAF rate limit**: Should WAF block an IP address that sends more than 300 requests in 5 minutes, on both distributions?

**How the rule works.** WAF counts the requests from each IP address over the last 5 minutes. An address above the limit gets `403 Forbidden` for every request, until its count falls below the limit again. The count includes every request to the distribution: the pages, the files and `/api/*`.

**Real use.** These are Claude's estimates:

- The first visit loads about 10 files and calls `GET /api/todos` once. A later visit takes most files from the browser's cache.
- Each change sends 2 API requests: the change, and the list's reload.
- A person who makes one change every 2 seconds for 5 minutes sends about 300 requests. Real use stays far below that.

**A flood.** At a limit of 300, one IP address can send at most about 1 request per second before WAF blocks it. A flood from thousands of addresses can still pass WAF. The throttle (rate 10) then caps the cost behind CloudFront.

**What a blocked person sees.** WAF answers a plain `403`. The React front end shows its general error message for a failed request. A custom WAF response needs the Pro plan.

**One edge.** Many people can share one IP address, such as in an office or on a mobile network. They share one count too. For a small project, that is unlikely to matter.

- **A. 300 requests in 5 minutes, for each IP address, on both distributions.**
- **B. 1,000 requests in 5 minutes.** Safer for shared addresses. One address can send about 3 requests per second before WAF blocks it.
- **C. Another value, which you write in your answer.**

➡️ A.

**Answer:**
A

---

❓ **Q3** - **The WAF rules**: Should each web ACL hold only the rate rule, with no AWS managed rule sets?

The Free plan allows 5 WAF rules, and AWS's managed rule sets count against that. A managed rule set such as the "Core rule set" blocks requests that look like common attacks. It can also block normal requests by mistake, for example a request body above 8 KB. The API already checks every request body with zod (`common/src/todos.ts`), and API Gateway checks every token.

- **A. Only the rate rule.** Every other request passes WAF.
- **B. The rate rule plus AWS's "Core rule set".** Extra protection, with a risk of blocking normal requests.

➡️ A.

**Answer:**
A

---

❓ **Q4** - **If AWS refuses the subscription**: If AWS refuses the Free plan for a distribution, should this feature ship without the plan, and move the plan to a follow-up?

Two points stay unproven until the first subscription (round 3, Q5): the managed cache policies, and two plans that share the apex domain `msemko.com`. If either fails, `aws_pricingplanmanager_subscription` fails with a `ValidationException`, and the deploy stops.

The first deploy that adds the plan goes to Staging. So a refusal shows up on Staging, before Production.

A web ACL without the plan costs about 6 USD a month for each distribution. Two cost about 12 USD a month, which is above your 10 USD monthly limit.

- **A. Ship the sign-in without the plan.** The builder removes the subscription and the web ACL from the feature, and records the refusal's message. The plan becomes a follow-up feature.
- **B. Hold the release until the plan works.** The builder looks for a change that makes the distribution eligible, such as other cache policies.
- **C. Keep the web ACL on Production only, with pay-as-you-go pricing,** at about 6 USD a month.

➡️ A. The sign-in doesn't need the plan, and a refusal says exactly what to fix.

**Answer:**
A

---

❓ **Q5** - **The forwarding address**: Should the Gmail address that receives the forwarded mail be a new variable in `infra/account/terraform.tfvars`?

`infra/account/` already holds one email address: `alert_email`, which receives the budget alerts (`infra/account/main.tf`). Its value lives in `infra/account/terraform.tfvars`, which git ignores (`.gitignore`, `*.tfvars`). So the address never reaches git.

SES starts in its "sandbox". In the sandbox, SES sends only to addresses that you verify. Terraform creates the verification request, and you click a link in an email from AWS once. The forwarder needs nothing more from the sandbox: it sends only to your address. The sandbox allows 200 emails a day.

- **A. A new variable, such as `forward_to_email`, in the same `terraform.tfvars`.** It can hold the same address as `alert_email`.
- **B. Use `alert_email` for both.** One variable, but one name then means two things.

➡️ A.

**Answer:**
A

---

❓ **Q6** - **Spam and viruses**: Should the forwarder drop each message that SES marks as spam or as a virus?

SES scans each message that it receives, and gives a verdict for spam and for viruses. The forwarding function can read the verdicts before it forwards. An address that appears on a public page, such as the privacy policy, gets spam.

- **A. Drop messages with a failed spam or virus verdict.** The message stays in the S3 bucket until Q7's deletion, so you can still find it.
- **B. Forward every message.** Gmail's own spam filter then decides.

➡️ A.

**Answer:**
A

---

❓ **Q7** - **How long the bucket keeps each message**: Should the S3 bucket delete each stored message after 30 days?

SES stores each received message in the S3 bucket before the function forwards it. The bucket keeps the message until a lifecycle rule deletes it. The forwarded copy stays in your Gmail.

These messages are data that people send you. The privacy policy (`privacy-policy.md`, "What I store") doesn't mention them yet.

- **A. Delete each message after 30 days. The privacy policy gets one more item under "What I store":** "Emails that you send to `admin@todos.msemko.com`. A copy goes to my inbox, and the stored original is deleted after 30 days."
- **B. Delete each message after 7 days,** with the same policy item and "7 days".
- **C. Keep every message.** The policy item then says that the originals are kept.

➡️ A.

**Answer:**
A

---

❓ **Q8** - **Replies and the forwarded message**: Should your replies come from your Gmail address, with "send as `admin@todos.msemko.com`" out of scope?

**How a forwarded message looks.** The original sender's address can't be the sender of the forwarded copy: SES can send only from a verified domain. So the function rewrites the message:

- **From:** `admin@todos.msemko.com`, with the original sender's name, such as `"John Smith via TODO" <admin@todos.msemko.com>`.
- **Reply-To:** the original sender's address. So "Reply" in Gmail answers the original sender.
- The subject and the body stay as they are.

**Replies.** A reply from Gmail comes from your Gmail address. To reply as `admin@todos.msemko.com`, Gmail needs an outgoing mail server for that address: SES's SMTP credentials, added in Gmail's "Send mail as" settings. That is a manual setup with a stored password, and SES must leave the sandbox to send to strangers.

- **A. Replies come from your Gmail address. "Send as" is out of scope.**
- **B. Add "send as `admin@todos.msemko.com`" to this feature:** SMTP credentials, a request to AWS to leave the SES sandbox, and a checklist for Gmail's settings.

📏 **Scope:** Option B adds SMTP credentials and the SES production access request.
   **Now:** your replies look official from the first deploy. AWS reviews the production access request by hand, which can take a day or more, and can refuse it.
   **Follow-up:** the forwarder ships without the review. Adding "send as" later changes nothing in the forwarder.

➡️ A.

**Answer:**
A

---
