# CI signs in to AWS through OIDC roles in `infra/account/`

The deploy workflows sign in to AWS through OpenID Connect (OIDC). GitHub gives each job a short-lived signed token. AWS trades the token for keys that expire after about an hour. `infra/account/` holds the OIDC identity provider and two IAM roles, one for the Staging deploy and one for Production. Each role trusts only jobs from `MadOgre/to-do-list` in the matching GitHub environment, `staging` or `production`, and both environments allow only `master`. No AWS key lives in GitHub. The developer applies `infra/account/` from the laptop, so a CI role never changes its own permissions.

## Considered Options

- **An AWS access key in a GitHub secret** (rejected). The key never expires, and a stolen key works for years.
- **`AdministratorAccess` on the roles** (rejected). The policy lists the services that Terraform uses: Lambda, API Gateway, DynamoDB, S3, CloudFront, ACM, Route 53 and CloudWatch Logs. It also allows IAM actions on roles named `tdl-*` only. The policy stops mistakes. It doesn't stop a determined attacker, because a role that can create IAM roles can give a new role more rights. The trust policy is the main protection.
- **Each role in its own Environment's folder** (rejected). A CI deploy would then apply its own role, and a bad change could lock the CI out.

## Consequences

- A new kind of AWS resource in `infra/modules/app/` needs a policy change in `infra/account/` first, applied from the laptop. Until then, the CI deploy fails with an access error.
- The role ARNs live in a GitHub environment variable, `AWS_ROLE_ARN`, not in the public workflow files.
