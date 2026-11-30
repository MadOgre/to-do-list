# Spec review: ticket 04, `/api/*` through CloudFront

Diff: 35c2171 (`infra/CLAUDE.md`, `infra/modules/app/site.tf`). Rulings checked: none apply to this ticket.

## What matches the ticket

- "Every method, and no caching": `site.tf:126-130` lists all seven methods and uses `Managed-CachingDisabled`.
- "The origin is the API's own domain, with no origin path": `site.tf:100-110` strips `https://` from `api_endpoint`, sets no `origin_path` and uses `https-only` with TLSv1.2.
- "forwards the query string and every viewer header except `Host`": `site.tf:131` uses `Managed-AllViewerExceptHostHeader`.
- "`redirect-to-https`": `site.tf:132`.
- "The same CloudFront Function runs on the viewer request": `site.tf:134-137`. In `api/cloudfront-function/viewer-request.js:68-81`, the password check runs before the `/api/` branch, and `/api/` URIs pass through without the rewrite to `/index.html`.
- "Don't add a custom error response": the diff adds none.
- The diff changes no API code and no frontend code. It does not change the API Gateway URL.
- "`infra/CLAUDE.md` gets the `/api/*` behavior": `infra/CLAUDE.md:28`.

I found no scope creep. I found no wrong behavior in the diff.

## Findings

### F1: partial, new, no severity class

The criteria say: "The manual check passes, with steps 2, 5, 6, 9, 10 and 12 of the spec's closing check" and "`terraform plan -lock=false` in the staging folder shows only the change to the distribution."

In `docs/planning/cloud-deployment/tickets/04-api-through-cloudfront.md:39-52`, every Testing acceptance criterion and every Acceptance criterion is still unticked. The seam is a manual check on real AWS (Seam 1), so no automated test covers these criteria. The repository holds no record that the scenarios ran. These are the password change in an open tab, the DELETE with and without `?completed=true`, the PATCH with an unknown ID and `GET /api/nope`.

Thus the code shows the configuration, but nothing proves the behavior. One example is that `{"message":"Not Found"}` comes back and not `index.html`. The developer must run the manual check before the ticket closes.
