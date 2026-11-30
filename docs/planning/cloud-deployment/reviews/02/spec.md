# Spec review: ticket 02, the CloudFront Function checks the Staging Password

Commit reviewed: f966390. Rulings: none.

## Summary

The diff builds the ticket. The function returns 401 with `WWW-Authenticate: Basic realm="Staging"` and the body "Staging needs a password." in each case that the ticket lists. The function splits at the first colon, compares the scheme without regard to case, and fails closed on a missing key, an empty value or a failed read. The check comes before the `/api/` branch. The tests use the agreed seam: the handler in a Node `vm` sandbox, with a stand-in `cf.kvs()`. The tests check literal values, such as the hard-coded `bWU6b3JhbmdlLWNhdA==`. The `basicCredentials` helper encodes with `Buffer`, and the function decodes with `atob`, so the helper isn't tautological.

All 7 ticked scenarios set up the Given through the seam and check their Then as literal values. The ticket's Seam section maps "sign-in box" to the header and "page shows" to the body. The extra acceptance criteria are covered too: a non-Basic scheme, lowercase `basic`, invalid base64, no colon, a colon in the password, an empty stored value, a failed read, and the check turned off (the `basic_auth_enabled = false` test passes a store with no password and expects no 401).

## Findings

### F1: wrong. A password with non-ASCII characters never matches

- Provenance: new.
- Severity: wrong behavior on a reachable input. The failure is safe: it locks the developer out and lets nobody in.
- Location: `api/cloudfront-function/viewer-request.js:28`, `credentials = atob(encodedCredentials);`
- Ticket: "The password doesn't match the stored value exactly."
- Problem: `atob` returns one character per byte (Latin-1). Browsers encode Basic credentials as UTF-8. The KeyValueStore returns a decoded string. So for a stored password such as `orange-café`, the decoded header value differs from the stored value, and the right password gets 401. ASCII passwords work. Fix: UTF-8-decode the bytes before the comparison, or document an ASCII-only password in the staging docs (ticket 08). No test covers this case.

### Note, no finding

The test gives the sandbox Node's `atob`. So the "invalid base64" case proves Node's throw, not the throw of the cloudfront-js-2.0 runtime. If the runtime returns garbage instead of throwing, the colon check or the comparison still fails closed. This is acceptable at the agreed seam. Ticket 08's manual check covers the real runtime.

No scope creep. No missing requirement.
