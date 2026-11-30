# Spec review round 1 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

❓ **Q1** - **Does reviewer A's paraphrase match your intent?**: A fresh reviewer read only the spec and the project. The reviewer described the work like this:

> I would add `infra/envs/prod/` (a copy of staging's config with the password check off, the domain `todos.msemko.com`, the `tdl-prod-` prefix, and deletion protection and point-in-time recovery on). I would make the module's KeyValueStore conditional with `count` and a `moved` block. I would replace the staging upload script with `bin/upload-frontend.sh staging|prod`, which also writes `/version.json`. I would add `pnpm deploy:prod`. I would add `prod` as a `DATABASE` value, with a startup warning and with the table chosen by `DATABASE`. I would update the docs and the ADRs. I would add unit tests for the database choice.

Does this description match what you want?

- A. Yes.
- B. No. Say what is different.

➡️ A. Reviewer B's paraphrase says the same things.

**Answer:**
A

---

❓ **Q2** - **What should invariant 2 protect, now that `bin/upload-staging-site.sh` goes away?**: Invariant 2 says that `pnpm deploy:staging` and `bin/upload-staging-site.sh` work as today, with the same output. Rule 6 removes `bin/upload-staging-site.sh` and puts `bin/upload-frontend.sh staging` in its place. Rule 8 adds the `/version.json` upload to every deploy, so the output of the Staging deploy gets new lines. Both reviewers found that the invariant and the rules contradict each other.

What should invariant 2 say?

- A. `pnpm deploy:staging` keeps its three steps, the upload order, the cache headers and its last line, `Staging: <url>`. The new `/version.json` upload is the only new output.
- B. `pnpm deploy:staging` keeps only its last line, `Staging: <url>`.
- C. Remove invariant 2. Rules 1, 6 and 8 already describe the Staging deploy.

➡️ A. The answer keeps the protection that the invariant was for, and allows the change that rule 8 asks for.

**Answer:**
A

---

❓ **Q3** - **What should `pnpm invoke` do with `DATABASE=prod`, or with a wrong or missing `DATABASE`?**: `pnpm invoke` runs the built function with a sample event (`api/dev/invoke.ts`). Today `pnpm invoke` doesn't check `DATABASE`. The repository (`api/src/resources/todos/todos-repository.ts`) passes `DATABASE` to `dynamoDbClientConfig`, which gives the SDK's defaults for an unknown or missing value. With this feature, `DATABASE=prod` sends `pnpm invoke` to the Production table (rule 12). Only the dev server prints the Production warning and refuses a wrong value (rules 10 and 11). The comment on `devDatabase` (`api/dev/dev-database.ts`) says: "There is no default, so nobody reaches AWS without meaning to."

What should `pnpm invoke` do?

- A. `pnpm invoke` uses the same check as the dev server. The check refuses a wrong or missing value with `DATABASE must be local, staging or prod (see .env.example)`. With `DATABASE=prod`, `pnpm invoke` prints the same Production warning line before it runs.
- B. `pnpm invoke` prints the Production warning with `DATABASE=prod`, and doesn't check other values, as today.
- C. `pnpm invoke` stays as today: no check and no warning.

➡️ A. ADR 0008 says that only the startup warning stands between a developer and Production's data. The `devDatabase` comment says that nobody reaches AWS without meaning to. `pnpm invoke` can reach Production too.

**Answer:**
D (written by Claude from the discussion in chat). `pnpm invoke` accepts only `DATABASE=local`. With any other value, or with no value, `pnpm invoke` stops with an error before it runs the function. The purpose of `pnpm invoke` is to run the built bundle before a deploy, and DynamoDB Local is enough for that. Debugging with real data is the dev server's job, with its Production warning.

---

❓ **Q4** - **How should the glossary keep the Todo's Version apart from the version in `/version.json`?**: In `GLOSSARY.md`, **Version** is "A number on each Todo that grows by one with each change." Rule 8 writes `{ "version": "<git describe value>" }` to `/version.json`, which names the deployed code, not a Todo. The decisions keep the key `version` and the file name `/version.json`. The glossary has no term for the deployed code's value.

What should the glossary do?

- A. Add one line under **Version**: "The `version` in `/version.json` isn't a Todo's Version. It is the `git describe` value of the deployed code." Add no new term.
- B. Add a new term, such as **Deployed Version**, for the `git describe` value, and add "deployed version" to the _Avoid_ list of **Version**.
- C. Change nothing in the glossary.

➡️ A. The answer prevents the mix-up with the least new vocabulary. Only `/version.json` and its docs use the value.

**Answer:**
A

---

❓ **Q5** - **What should `bin/upload-frontend.sh` do with no argument, with extra arguments, or when `git describe` fails?**: Rule 7 says the script refuses "any argument other than `staging` or `prod`": it prints `Usage: bin/upload-frontend.sh staging|prod`, uploads nothing and exits with code 1. The rule doesn't say what happens with no argument or with two arguments. `git describe --tags --always --dirty` gives a short SHA even with no tags. The command fails only outside a git repo, for example in a CI job that copies the files without the `.git` folder. The script today runs with `set -euo pipefail` (`bin/upload-staging-site.sh`).

What should the script do?

- A. The script accepts exactly one argument, `staging` or `prod`. With no argument or more than one, the script prints the usage line, uploads nothing and exits with code 1. When `git describe` fails, the script stops with an error before it uploads anything.
- B. As A, but when `git describe` fails, the script writes `{ "version": "unknown" }` and continues.
- C. The script ignores extra arguments, and stops before any upload when `git describe` fails.

➡️ A. A deploy with no known version defeats the purpose of `/version.json`. Strict arguments fit a script that a CI job calls later.

**Answer:**
A

---
