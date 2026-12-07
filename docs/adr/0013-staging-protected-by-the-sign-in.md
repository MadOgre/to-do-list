# Staging is protected by the sign-in, not by a password

Changed by ADR 0019: Google's Testing mode doesn't keep strangers out, so the Staging Allowlist does.

Staging has no Staging Password. Only the Google accounts on the Staging Google project's test list can sign in, because that project stays in Google's Testing mode. The API refuses every todos request without a valid token. A stranger can open Staging's Sign-in Page, but can't sign in, and can't read or change a Todo. Staging answers every response with a status below 400 with `X-Robots-Tag: noindex`, so that search engines stay out. CloudFront doesn't run viewer response functions on a status of 400 or higher, so error responses have no such header. This replaces ADR 0004.

## Considered Options

- **Keep the password on the pages only** (rejected). The CloudFront Function would skip `/api/*`, so that the access token can use the `Authorization` header there. Two ways to keep strangers out, for no extra protection of the data.
- **Keep the password everywhere, and move the token to another header** (rejected). API Gateway's JWT authorizer would read a non-standard header, and a client would need both a Google account and a shared password.

## Consequences

- The KeyValueStore is gone. The CloudFront Free flat-rate plan doesn't support KeyValueStore (ADR 0016).
- The CloudFront Function stays, for the path rewrites to `index.html`. A second function on Staging adds the `noindex` header, because the Free plan forbids custom response headers policies.
- To share Staging, the developer adds the person's Google account to the test list (up to 100 accounts).
