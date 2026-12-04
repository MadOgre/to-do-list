# API Gateway's JWT authorizer checks every token

In AWS, API Gateway's JWT authorizer checks the access token on every todos route. It uses the user pool's issuer URL and the app client's client ID. A missing, expired or forged token gets `401`, and Lambda never runs. Lambda reads the Owner from `event.requestContext.authorizer.jwt.claims.sub`, and has no token code and no token package. Locally, the Express dev server plays API Gateway's part: it reads `sub` from the token and checks its expiry. It doesn't check the signature, because only programs on the developer's laptop can reach it.

## Considered Options

- **Lambda checks the token with `aws-jwt-verify`** (rejected). One check that runs the same way everywhere, but every refused request starts Lambda and costs money, and the deployed code needs the package.

## Consequences

- A request that API Gateway refuses never reaches the function's log. API Gateway's access log records it, with its `correlation_id` and status `401`.
- The dev server's e2e setting can skip the token entirely, and that shortcut never deploys, because `api/dev/` isn't part of the Lambda zip.
- A wrong issuer or client ID in Terraform shows up only on Staging, not locally.
