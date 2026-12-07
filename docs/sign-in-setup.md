# Sign-in setup

The manual steps of the Google sign-in, done once for the project, in this order. Each Environment has its own Google Cloud project, its own OAuth client and its own Cognito user pool. Terraform creates the user pools (`infra/modules/app/cognito.tf`). Google and the Google client secrets need your hands.

Run every command from the repo root, after `aws login`. Each command that writes to AWS changes the real account.

The values for each Environment:

| | Staging | Production |
| --- | --- | --- |
| Site | `https://todos-staging.msemko.com` | `https://todos.msemko.com` |
| Cognito's domain | `https://auth.todos-staging.msemko.com` | `https://auth.todos.msemko.com` |
| Google's redirect URI | `https://auth.todos-staging.msemko.com/oauth2/idpresponse` | `https://auth.todos.msemko.com/oauth2/idpresponse` |
| The client ID goes into | `infra/envs/staging/main.tf` | `infra/envs/prod/main.tf` |
| The client secret's parameter | `/tdl-staging/google-client-secret` | `/tdl-prod/google-client-secret` |
| Google's publishing status | Testing, always | In production, after step 5 |

## 1. Create the two Google Cloud projects and their OAuth clients

Do these steps twice: once for Staging, then once for Production. Take the values from the Environment's column of the table.

1. Open the [Google Cloud console](https://console.cloud.google.com/), and create a new project, such as "ToDoList Staging" or "ToDoList".
2. In the new project, open **Google Auth Platform**, and click **Get started**. Fill in the app's name and your support email. For **Audience**, choose **External**. Give your email as the contact address, and accept the policy.
3. Open **Branding**. Under **Authorized domains**, add `msemko.com`. Set the home page to the Environment's site, and the privacy policy link to the site with `/privacy`, such as `https://todos.msemko.com/privacy`.
4. Open **Data Access**, click **Add or remove scopes**, and select `openid`, `.../auth/userinfo.email` and `.../auth/userinfo.profile`. Google calls all three non-sensitive, so they need no review.
5. Open **Audience**. The publishing status is **Testing**. Keep it, for both projects, until step 5.
   - Google lets any Google account sign in to a Testing app that asks only for `openid`, `email` and `profile`. The Staging Allowlist of step 2 decides who can sign in to Staging (ADR 0019), so the Staging project needs no test users.
6. Open **Clients**, and click **Create client**. Choose **Web application**. Under **Authorized JavaScript origins**, add Cognito's domain. Under **Authorized redirect URIs**, add Google's redirect URI. Click **Create**.
7. Google shows the client ID and the client secret. Copy the client ID into `google_client_id` in the Environment's `main.tf`, in place of `XXXXXXX.apps.googleusercontent.com`, and commit the change. The client ID isn't a secret.
8. Keep the client secret for step 2. Never put it into a file in the repo. **Clients** shows it again later, if you lose it.

To check the result, open **Clients**. The list shows the new client, with the redirect URI.

## 2. Put the two Google client secrets into Parameter Store

Terraform reads each secret at each plan, so put both in before the first deploy with the sign-in. A standard parameter costs nothing.

1. Run the first command. It waits for your input and shows nothing. Paste the Staging client secret, then press Enter:

   ```sh
   read -rs google_client_secret
   ```

2. Run the next two commands. The first creates the parameter, encrypted with AWS's own key `aws/ssm`. The second removes the secret from the shell:

   ```sh
   aws ssm put-parameter --name /tdl-staging/google-client-secret --type SecureString --value "$google_client_secret"
   unset google_client_secret
   ```

3. Do steps 1 and 2 again with the Production client secret, and the name `/tdl-prod/google-client-secret`.

To check the result, run this command for each name. It prints `SecureString`, and not the secret:

```sh
aws ssm get-parameter --name /tdl-staging/google-client-secret --query Parameter.Type --output text
```

To change a secret later, add `--overwrite` to the `put-parameter` command. The next deploy gives the new secret to Cognito.

### The Staging Allowlist

Only the Google accounts whose email addresses are on the Staging Allowlist can sign in to Staging (ADR 0019). The list holds personal addresses, so it lives in Parameter Store, not in git. With no parameter, nobody can sign in to Staging.

1. Put in the list, your own address too, separated by commas with no spaces:

   ```sh
   aws ssm put-parameter --name /tdl-staging/sign-in-allowlist --type StringList --value "you@gmail.com,tester@example.com"
   ```

2. To change the list later, run the same command with the whole new list, and add `--overwrite`. The change applies at the next sign-in, with no deploy.

To check the result, run this command. It prints the list:

```sh
aws ssm get-parameter --name /tdl-staging/sign-in-allowlist --query Parameter.Value --output text
```

A person who is no longer on the list can't sign in again, but may stay signed in until the refresh token expires (30 days). To end the session at once, delete the person's User from Staging's user pool.

### Before the first deploy

1. Do steps 3 and 4 first, because the account configuration needs `forward_to_email`. Then apply the account configuration, so the deploy roles may change Cognito and read the two parameters (ADR 0011). Terraform shows the plan and asks for `yes`. The plan changes the policies `deploy` of the roles `github-deploy-staging` and `github-deploy-production`, and creates the email forwarder's resources (`infra/account/mail.tf`), if they aren't there yet:

   ```sh
   terraform -chdir=infra/account apply
   ```

2. Deploy Staging with `pnpm deploy:staging`, or merge into `master`. The first apply takes several minutes, because Cognito sets up its domain.

## 3. Set `forward_to_email` in the account's `terraform.tfvars`

The email forwarder sends each message to `admin@todos.msemko.com` on to this address, such as your Gmail address. The address is personal, so it stays out of git.

1. If `infra/account/terraform.tfvars` isn't there, copy `infra/account/terraform.tfvars.example` to it, and fill in `alert_email` too. Git ignores `terraform.tfvars`.
2. Set `forward_to_email` to your own address, next to `alert_email`:

   ```hcl
   forward_to_email = "you@gmail.com"
   ```

## 4. Verify the forwarding address in SES

SES stays in its sandbox, so it sends only to verified addresses. Terraform doesn't create this identity: it only lets the forwarder send to the address.

1. Open the [SES console](https://us-east-1.console.aws.amazon.com/ses/home?region=us-east-1#/identities) in the region `us-east-1`, and open **Identities**.
2. If the address from step 3 is in the list with the status **Verified**, skip the rest of this step.
3. Otherwise, click **Create identity**. Choose **Email address**, type the address from step 3, and click **Create identity**.
4. AWS sends an email to the address. Click the link in that email. The status in **Identities** changes to **Verified**.

After the apply, SES verifies `todos.msemko.com` by itself, when it finds the DKIM records that Terraform writes into Route 53. That can take up to 72 hours, and mostly takes a few minutes. Mail to `admin@todos.msemko.com` works from then on.

## 5. Publish the Production Google project

Until this step, only the test users of the Production project can sign in to Production. Production is open to every Google account (Invariant 7).

1. In the Google Cloud console, choose the Production project.
2. Open **Google Auth Platform**, then **Audience**.
3. Click **Publish app**, then **Confirm**. If Google asks to verify the app's branding, follow the steps on the page.

To check the result, **Audience** shows the publishing status **In production**. Then sign in on `https://todos.msemko.com` with a Google account that isn't a test user.

The Staging project stays in Testing mode. Publishing it changes nothing about who can sign in: the Staging Allowlist decides that.

## 6. Copy Cognito's values into `frontend/.env.local`

Do this after the first Staging deploy. `pnpm dev` signs in with Staging's user pool.

1. Print the two values:

   ```sh
   terraform -chdir=infra/envs/staging output -raw cognito_domain
   terraform -chdir=infra/envs/staging output -raw cognito_client_id
   ```

2. Put them into `frontend/.env.local`, which git ignores. Create the file if it isn't there:

   ```sh
   VITE_COGNITO_DOMAIN=https://auth.todos-staging.msemko.com
   VITE_COGNITO_CLIENT_ID=<the client ID from the second command>
   ```

3. Restart `pnpm dev`, because Vite reads the file only at its start.

To check the result, open <http://localhost:9000/sign-in>, and click "Continue with Google". The browser goes to Google, through `https://auth.todos-staging.msemko.com/oauth2/authorize`. After the sign-in, the to-do screen shows.

Each new clone does this step too: see step 7 of the first-time setup in [`local-development.md`](local-development.md#first-time-setup).

## 7. Set `SEED_OWNER_ID` in the root `.env`

See step 6 of the first-time setup in [`local-development.md`](local-development.md#first-time-setup).

## The cleanup

After the steps above, the Demo Owner's Todos (`owner_id` `"demo-owner"`) are useless: no User's `sub` matches it. Two commands delete them, with no new code:

1. Locally: `pnpm db:reset`. The reset writes the six Demo Todos under `SEED_OWNER_ID`.
2. After the Staging deploy: `pnpm seed:staging`, and type `yes`. Seed Staging deletes the Todos of `SEED_OWNER_ID` and `"demo-owner"`, then writes the six Demo Todos under `SEED_OWNER_ID`.

Production keeps its Demo Owner's Todos. Nobody sees them.
