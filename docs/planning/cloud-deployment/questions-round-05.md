# Round 5 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

I recorded your round 4 answers in `decisions.md`: the 20 rules, the ten builder's discretion values, and the deletion of dev's Todos.

This round gives each rule its examples. In the tables, the Staging Password is `orange-cat`, and `<site>` stands for the staging CloudFront URL, such as `https://d1234abcd.cloudfront.net`.

---

❓ **Q1** - **The Staging Password (rules 1 to 4)**: Are these results right?

Rule 1, "Every path asks for the Staging Password", rule 2, "An empty KeyValueStore lets nobody in", rule 3, "The right password gives the normal app", and rule 4, "A password change takes effect within seconds":

| Rule | Scenario | Given | Then |
| --- | --- | --- | --- |
| 1 | No password, a page | a fresh browser opens `<site>/` | 401, and the browser shows its sign-in box, named "Staging" |
| 1 | No password, the API | `curl <site>/api/todos`, with no password | 401, with the body "Staging needs a password." No Todos come back |
| 1 | Wrong password | the password `orange-dog` | 401, and the sign-in box shows again |
| 1 | Cancel | you press Cancel in the sign-in box | the page shows "Staging needs a password." |
| 2 | No password set yet | the KeyValueStore has no `password` key, and you type `orange-cat` | 401 |
| 3 | The right password | you type any user name, such as `me`, or none, and `orange-cat` | the Home Page shows the Todos from the staging table |
| 3 | Normal use | after you sign in, you add the Todo "Buy milk", complete it, then press "Clear Completed" | each change works, and no second sign-in box shows |
| 4 | A change while a tab is open | the password changes from `orange-cat` to `green-cat`, and you then complete a Todo in an open tab | the browser shows the sign-in box. After you type `green-cat`, the change goes through |

➡️ Yes, all eight results are right.

Also checked, nothing to decide: a very long password (the browser sends it as it is, and the check compares it), several people at once (each browser signs in alone), time zones (the check has no dates).

**Answer:**
Yes

---

❓ **Q2** - **Paths (rules 5 to 8, and 19)**: Are these results right?

Rule 5, "Page paths load `index.html`", rule 6, "`/api/` paths reach the API unchanged", rule 7, "A missing file gets an error, not `index.html`", rule 8, "The bucket's own URL answers Access Denied", and rule 19, "The password check can be turned off". Every row except the last has the right password:

| Rule | Scenario | Given | Then |
| --- | --- | --- | --- |
| 5 | The home path | `<site>/` | the Home Page |
| 5 | An unknown page | `<site>/anything` | the app's NotFound Page |
| 5 | A reload | you press F5 on `<site>/` | the Home Page again |
| 5 | `/api` with no slash | `<site>/api` | the app's NotFound Page, because `/api` with no slash isn't under `/api/` |
| 6 | A query string | `DELETE <site>/api/todos?completed=true` | 204, and the Completed Todos are gone |
| 6 | No query string | `DELETE <site>/api/todos` | 400, with the outcome `invalid_query`, the same as from the API Gateway URL |
| 6 | An unknown ID | `PATCH <site>/api/todos/019ac000-9999-7000-8000-000000000000` | 404, with the outcome `not_found` |
| 6 | An unknown route | `GET <site>/api/nope` | 404, with API Gateway's own body `{"message":"Not Found"}`, not `index.html` |
| 7 | A missing file | `<site>/assets/missing.js` | 403 from the bucket, not `index.html` |
| 7 | A page path with a dot | `<site>/my.page` | 403, because a dot looks like a file extension. The app has no such Page today |
| 8 | The bucket's own URL | `https://<bucket>.s3.amazonaws.com/index.html` | 403, "Access Denied" |
| 19 | The check turned off | `basic_auth_enabled = false`, no password, `<site>/anything` | the app's NotFound Page with no sign-in box. The function still rewrites the path, and only skips the password |

➡️ Yes, all twelve results are right.

Also checked, nothing to decide: old data (the paths store nothing), a trailing slash such as `/anything/` (the same as `/anything`, rule 5).

**Answer:**
Yes

---

❓ **Q3** - **The deploy (rules 9 to 13)**: Are these results right?

Rule 9, "The deploy runs its steps in order and stops at a failure", rule 10, "Anything but `yes` at Terraform's prompt stops the deploy", rule 11, "A deploy without an AWS login changes nothing", rule 12, "A rerun finishes a failed deploy", and rule 13, "Visitors get the new version within minutes":

| Rule | Scenario | Given | Then |
| --- | --- | --- | --- |
| 9 | Everything works | you run `pnpm deploy:staging`, and type `yes` | the deploy ends with the line `Staging: <site>` |
| 9 | A type error | the frontend has a type error | the build fails with `tsc`'s message. Terraform doesn't start, and nothing changes in AWS |
| 10 | No at the prompt | you type `no` at Terraform's prompt | Terraform prints "Apply cancelled.", and the deploy stops. Nothing is uploaded |
| 11 | No AWS login | your AWS session has expired | Terraform fails before the prompt, with AWS's credential error. Nothing changes in AWS |
| 12 | A failed invalidation | the invalidation fails, then you run `pnpm deploy:staging` again | Terraform shows "No changes", the upload copies nothing new, and the invalidation runs |
| 12 | A removed file | the new build no longer has `assets/old-a1b2.js` | the upload deletes `assets/old-a1b2.js` from the bucket |
| 13 | A new version | you deploy a change to the page title, then wait 5 minutes | a reload at `<site>/` shows the new title |

➡️ Yes, all seven results are right.

Also checked, nothing to decide: two deploys at once (Terraform's state lock stops the second one), the first deploy (the same steps, and every request gets 401 until you put the password in, rule 2).

**Answer:**
Yes

---

❓ **Q4** - **Seed Staging (rules 14 to 17)**: Are these results right?

Rule 14, "Seed Staging warns and waits for `yes`", rule 15, "Seed Staging leaves exactly the six Demo Todos", rule 16, "Seed Staging is safe to repeat", and rule 17, "Seed Staging stops without a login or a table". Seed Staging checks the login and the table first, and shows the warning only after both checks pass:

| Rule | Scenario | Given | Then |
| --- | --- | --- | --- |
| 14 | The warning | you run `pnpm seed:staging` | the warning: "This deletes every Todo in the AWS table tdl-staging-todos, then writes the 6 Demo Todos. Type yes to continue:" |
| 14 | Not quite yes | you type `y`, or `YES`, or press Enter | "Stopped. Nothing changed.", and the table stays as it was |
| 15 | Test Todos in staging | staging has the 6 Demo Todos and 3 test Todos, and you type `yes` | "Deleted 9 Todos. Wrote 6 Todos.", and staging has the 6 Demo Todos only |
| 15 | An empty table | staging has no Todos, and you type `yes` | "Deleted 0 Todos. Wrote 6 Todos." |
| 16 | Two runs | you run Seed Staging twice | after each run, the same 6 Todos, with the same IDs from `TODOS_SEED` |
| 17 | No AWS login | your AWS session has expired | "Not logged in to AWS. Run aws login, then run pnpm seed:staging again." No warning, nothing deleted |
| 17 | Not deployed | the table `tdl-staging-todos` doesn't exist | "The table tdl-staging-todos doesn't exist. Run pnpm deploy:staging first." No warning, nothing deleted |
| 17 | A failure part-way | the network drops after 3 of 9 deletes | AWS's error message, and the exit code 1. Staging can then hold fewer Todos. A rerun gives the 6 Demo Todos |

➡️ Yes, all eight results are right.

Also checked, nothing to decide: Todos of another Owner (every Todo has the Demo Owner today, and Seed Staging deletes every Todo anyway), someone using staging during the run (the app shows the new list at its next refetch).

**Answer:**
Yes

---

❓ **Q5** - **Local development and dev (rules 18 and 20)**: Are these results right?

Rule 18, "`DATABASE=staging` uses the staging table", and rule 20, "Dev is gone at the end":

| Rule | Scenario | Given | Then |
| --- | --- | --- | --- |
| 18 | Staging | `DATABASE=staging`, `TODOS_TABLE=tdl-staging-todos`, logged in | `pnpm dev` starts, and the app on port 9000 shows staging's Todos |
| 18 | Staging, no login | `DATABASE=staging`, your AWS session has expired | the server starts and prints the not-logged-in warning. The todos routes fail until you log in |
| 18 | The old value | `DATABASE=dev` | the server stops with "DATABASE must be local or staging (see .env.example)" |
| 18 | No value | `DATABASE` is missing | the same message as for `dev` |
| 20 | Dev is gone | you run `pnpm deploy:dev` after the last step | pnpm says that the script `deploy:dev` doesn't exist |

➡️ Yes, all five results are right.

Also checked, nothing to decide: `DATABASE=local` (unchanged, the invariant "`pnpm dev` serves the frontend on port 9000 with the `/api` proxy, and the API on port 3000 against DynamoDB Local").

**Answer:**
Yes

---

❓ **Q6** - **How each rule is checked**: Should the rules be checked as below?

- **Unit tests:** the CloudFront Function's logic gets unit tests with Vitest: the password check (rules 1 to 3), the path rewrite (rule 5, rule 6 for the paths under `/api/`, rule 7, and rule 19), with a stand-in for the KeyValueStore. Seed Staging's warning and its stop on anything but `yes` (rule 14) get unit tests, with no AWS call. The `DATABASE` check (rule 18) gets a unit test.
- **A manual check** for everything that needs real AWS: rules 4, 6 (through CloudFront), 8 to 13, 15 to 17, and 20. The spec turns them into one numbered checklist for the first deploy.

➡️ Yes.

**Answer:**
Yes

---
