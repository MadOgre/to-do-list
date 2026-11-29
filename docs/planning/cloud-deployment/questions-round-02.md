# Round 2 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

Facts that the questions use:

- A CloudFront Function is a small piece of JavaScript that runs on each request, before CloudFront looks at the bucket or the API. It can check a password and change the path. It has no network access, so it can't call Parameter Store or other AWS services.
- A CloudFront KeyValueStore is a small store of key and value pairs that belongs to CloudFront. A CloudFront Function can read it on each request. A changed value takes effect within seconds, with no deploy. Reads cost a few cents per million.
- Lambda@Edge is a Lambda function that runs at CloudFront. It can call other AWS services. It is slower to deploy, and it writes its logs in many AWS regions.
- In chat, the KeyValueStore replaced Parameter Store, which had replaced Secrets Manager. See "The Staging Password lives in a CloudFront KeyValueStore" in `decisions.md`. CloudFront, CloudFront Functions, the KeyValueStore and S3 stay inside the free tier or close to zero at staging's traffic.
- A CloudFront "custom error response" (for example, "show `index.html` for every 404") applies to the whole distribution, also to `/api/*`. The API's own 404 body with the outcome `not_found` then becomes `index.html`.
- Clear Completed Todos sends a query string (`DELETE /api/todos?completed=true`), so CloudFront must pass query strings to the API.
- The API Gateway URL (`https://<id>.execute-api.us-east-1.amazonaws.com`) stays reachable on the internet. CloudFront doesn't hide that URL.
- `GLOSSARY.md` defines **Seed** as "Filling a newly created local todos table with the Demo Todos". The staging command doesn't fit that definition: it writes to a table in AWS.
- I added three terms to `GLOSSARY.md`: **Environment**, **Staging** and **Staging Password**. Tell me if a definition is wrong.

---

❓ **Q1** - **How the password check works**: Should a CloudFront Function check the Staging Password, and read the password from a CloudFront KeyValueStore on each request?

- **A. A CloudFront Function with a KeyValueStore.** The password lives only in the KeyValueStore: not in git, not in the function code and not in the Terraform state. You change the password with a CLI command, and the change takes effect within seconds.
- **B. A CloudFront Function, filled by Terraform from Parameter Store.** Terraform copies the password into the function code at each `terraform apply`. The password then also lands in the Terraform state, and a changed password waits for the next `pnpm deploy:staging`.
- **C. Lambda@Edge.** Lambda@Edge is slower, costs a little per request, and logs in many regions.

➡️ A.

**Answer:**
A

---

❓ **Q2** - **Who sets the password**: Should Terraform create the KeyValueStore empty, and should you put the password in by hand, with two AWS CLI commands? The staging docs that this feature writes (`infra/CLAUDE.md` and `docs/local-development.md`) will give both commands.

Terraform then creates the store and connects the store to the function, but never writes or reads the password. Until you put the password in, the function finds no password and answers every request with 401. Nobody gets in, which is a safe failure. The CLI needs two commands, because each write names the store's current version (an ETag) that a read gives first.

- **A. You put the password in by hand, and Terraform never touches the password.** The password stays out of git, out of Terraform files and out of the state.
- **B. Terraform writes the password from a gitignored `terraform.tfvars`.** You edit a file instead of running CLI commands. The password then sits in a file on your machine and in the Terraform state.
- **C. Terraform writes a random password.** You read the password with a CLI command. This adds the `hashicorp/random` Terraform provider, which needs your yes as a new dependency, and the password lands in the state.

➡️ A.

**Answer:**
A

---

❓ **Q3** - **The password on `/api`**: Should the `/api/*` paths on CloudFront ask for the Staging Password too, the same as the pages?

After you enter the password once, the browser sends the password with every request to the same site, also with the app's own `/api` requests. So the app keeps working without a second prompt.

- **A. Yes, `/api/*` asks for the password too.** Nobody gets the Todos through CloudFront without the password.
- **B. No, only the pages ask.** Anyone who guesses the CloudFront URL can read and change the Todos through `/api`.

➡️ A.

**Answer:**
A

---

❓ **Q4** - **The API Gateway URL**: Should the API Gateway URL stay open, without a password, in this feature?

Anyone who knows the API Gateway URL can call the API directly, without CloudFront and without the password. The URL is random, and nothing links to it. Blocking the URL needs extra parts, for example a secret header that CloudFront adds and the Lambda function checks.

📏 **Scope:** Option B adds a header check to the API and a header to CloudFront.
   **Now:** Staging's data is safe from anyone who finds the URL. The API's code changes, and every local request needs the header or a way around it.
   **Follow-up:** Nothing changes in the API now. Production needs the same decision, so it fits the production feature. The cost to add later is the same as now.

- **A. Defer to a follow-up.** The URL stays open, as it is for dev today. This matches the out-of-scope item "Real security for staging, such as AWS WAF or IP limits" (`decisions.md`, Out of scope).
- **B. Block the URL now**, with a secret header from CloudFront.

➡️ A.

**Answer:**
A

---

❓ **Q5** - **Deep links**: Should the CloudFront Function also send every page path without a file extension, such as `/anything`, to `index.html`?

The router in `frontend/src/routes.tsx` shows the NotFound Page for unknown paths, but only after `index.html` loads. The bucket has no file at `/anything`. A distribution-wide custom error response would also turn the API's own 404 into `index.html`, which breaks the invariant "The API's responses and outcome codes stay the same" (`decisions.md`, Invariants).

- **A. The function rewrites the path,** only on the bucket's paths, never on `/api/*`. A path such as `/assets/app.js` stays as it is. The API's 404 stays the API's 404.
- **B. A custom error response for the whole distribution.** This is simpler, but the API's errors change.

➡️ A.

**Answer:**
A

---

❓ **Q6** - **The upload**: Should `pnpm deploy:staging` upload the built frontend with `aws s3 sync --delete`, after `terraform apply`, and then make one CloudFront invalidation of `/*`?

- **A. The AWS CLI, after Terraform.** `aws s3 sync --delete` uploads the changed files and removes the old ones. Terraform manages the bucket, but not the files in it. The first 1,000 invalidation paths each month are free, and `/*` counts as one path.
- **B. Terraform uploads each file**, with one `aws_s3_object` for each file in `frontend/dist/`. Terraform then knows every file, but each new build hash makes a long plan, and Terraform has to guess each file's content type.

➡️ A.

**Answer:**
A

---

❓ **Q7** - **`DATABASE=staging`**: Your note under round 1, Q2 ("Smallest useful version"), says that `DATABASE=staging` replaces `DATABASE=dev`. Should the details be as follows?

- `DATABASE` takes `local` or `staging`. The dev server refuses `dev` and any other value.
- With `DATABASE=staging`, the local dev server uses the real staging table, after `aws login`. `.env.example` says that the server then changes staging's real data.
- `TODOS_TABLE` stays a separate setting. `.env.example` names `tdl-staging-todos` as the table for `DATABASE=staging`.

➡️ Yes, all three.

**Answer:**
Yes

---

❓ **Q8** - **When dev goes away**: Should dev's resources stay in AWS until staging works, and be destroyed in the last step of the feature?

- **A. Staging first, dev last.** You keep a working environment the whole time. The last step runs `terraform destroy` in `infra/envs/dev/` after your yes, then removes the folder and `pnpm deploy:dev`.
- **B. Dev first.** Destroy dev at the start, then build staging. For a while, nothing runs in AWS.
- **C. Rename dev to staging in place**, with `terraform state mv` and new resource names. Most resources get new names anyway, so AWS replaces them, and the state work brings risk for little gain.

➡️ A.

**Answer:**
A

---

❓ **Q9** - **The name for the staging command**: Should the glossary get a new term, **Seed Staging**, and keep **Seed** as the local word only?

Proposed definition: **Seed Staging**: Writing the Demo Todos to the staging todos table in AWS, after a warning and a yes. It is a separate command from Reset Local Database. _Avoid_: seed, reset staging.

- **A. A new term, Seed Staging.** **Seed** keeps its local meaning, so "the Seed" never means AWS.
- **B. Widen Seed** to "filling any todos table with the Demo Todos". One word then covers both, and a reader must check which table each time.

➡️ A.

**Answer:**
A

---
