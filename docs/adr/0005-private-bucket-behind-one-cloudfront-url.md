# A private bucket behind CloudFront, with the site and the API on one CloudFront URL

The built frontend lives in a private S3 bucket that only CloudFront can read. One CloudFront distribution serves the whole app: `/api/*` goes to the HTTP API, and every other path goes to the bucket. `INTENT.md` asked for a fully public bucket, but a public bucket's own S3 URL gets around the Staging Password. One URL for the site and the API also keeps the frontend's relative `/api` path. The build then has no API URL, and the API needs no CORS.

## Considered Options

- **A public bucket with S3 website hosting** (rejected). The bucket's own URL skips CloudFront and the password.
- **A custom error response that serves `index.html` for every 404** (rejected). The error response applies to the whole distribution, so the API's own 404 would become `index.html`. The CloudFront Function rewrites page paths instead, and never touches `/api/*`.

## Consequences

- A path with a file extension but no file, such as `/assets/missing.js`, gets 403 from the bucket, not `index.html`. A page path with a dot looks like a file in the same way.
- The API Gateway URL stays reachable on the internet without the password. A later feature can block it.
