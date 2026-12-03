# The Staging Password lives in a CloudFront KeyValueStore, and a CloudFront Function checks it

Superseded by ADR 0013.

Staging asks for one shared basic-auth password, the Staging Password, on every path: the pages and `/api/*`. A CloudFront Function checks each request, and reads the password from a CloudFront KeyValueStore. Terraform creates the store empty, and the developer puts the password in by hand with the AWS CLI. The password then lives in one place only: not in git, not in the function code and not in the Terraform state. A password change takes effect within seconds, with no deploy, and the cost is close to zero.

## Considered Options

- **Secrets Manager** (rejected). `INTENT.md` asked for it. One secret costs 0.40 USD a month, for rotation and replication that a password against random visitors doesn't need. A CloudFront Function also can't read Secrets Manager, because the function has no network access.
- **Parameter Store, copied into the function code by Terraform** (rejected). A standard parameter is free, but the password then lives in three places: the parameter, the function code and the Terraform state. A password change waits for a deploy.
- **Lambda@Edge, which reads a store at request time** (rejected). Lambda@Edge is slower, costs more per request, and writes its logs in many AWS regions.

## Consequences

- Until the developer puts the password in, the function answers every request with 401. A first deploy therefore locks everybody out, which is a safe failure.
- Basic auth uses the `Authorization` header, and so do the JWTs of a later login feature. That feature must change which paths the password covers.
