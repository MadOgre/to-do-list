# Spec review round 2 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

❓ **Q1** - **HTTP requests to the staging URL**: Should CloudFront redirect every `http://` request on the staging URL to `https://`?

Background: the spec doesn't set CloudFront's viewer protocol policy, so a builder can choose any of three. The browser sends the Staging Password in the `Authorization` header with each request. Over plain HTTP, anyone on the same network can read that header. The CloudFront URL has a certificate already, so HTTPS needs no domain and no extra cost. The API Gateway URL already answers HTTPS only.

- A. Redirect HTTP to HTTPS (`redirect-to-https`). A visitor who types `http://<site>` lands on `https://<site>`, and the browser sends the password only over HTTPS.
- B. HTTPS only (`https-only`). An `http://` request gets 403 from CloudFront, with no redirect.
- C. Allow both (`allow-all`). The password can travel over plain HTTP.

➡️ A. The browser then sends the password only over HTTPS, and a typed `http://` URL still works.

**Answer:**
A

---
