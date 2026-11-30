# Spec review: reviewer a

## Paraphrase

I would add `infra/envs/prod/` (a copy of staging's config with the password check off, the domain `todos.msemko.com`, the `tdl-prod-` prefix, and deletion protection and point-in-time recovery on). I would make the module's KeyValueStore conditional with `count` and a `moved` block. I would replace the staging upload script with `bin/upload-frontend.sh staging|prod`, which also writes `/version.json`. I would add `pnpm deploy:prod`. I would add `prod` as a `DATABASE` value, with a startup warning and with the table chosen by `DATABASE`. I would update the docs and the ADRs. I would add unit tests for the database choice.

## Findings

### F1 - Blocker - How `DATABASE` chooses the table is not specified

- **Where:** Behavior rule 12; Implementation Decisions, "The AWS table from `DATABASE`".
- **Problem:** `api/src/resources/todos/todos-repository.ts` reads `TODOS_TABLE` at import time and throws if it is unset. The root `.env` still sets `TODOS_TABLE` (`tdl-dev-todos`). The spec says `DATABASE` picks the table and `TODOS_TABLE` is ignored for non-local values. It doesn't say where the mapping lives. It doesn't say what function, with what signature, Seam 1 tests. It doesn't say whether the repository stops throwing when `TODOS_TABLE` is unset for `staging` or `prod`. It doesn't say who overrides `TODOS_TABLE` for the dev server and for `invoke`.
- **Why it matters:** Builders would put the mapping in different places. Some would override `process.env.TODOS_TABLE` and some would change the repository. Rule 12 is not observable at Seam 1 until the exported function is named.

### F2 - Major - `pnpm invoke` and `DATABASE` are described but the code doesn't match

- **Where:** Rule 12; Implementation Decisions; Open Question 2.
- **Problem:** The spec says `pnpm invoke` reads `DATABASE` and reaches the Production table. A search of `api/dev/invoke.ts` found no `DATABASE` use there. Open Question 2 is left open: does `invoke` print the warning, and does it refuse an unknown value? Rule 11 says only the dev server refuses.
- **Why it matters:** Builders would ship different `invoke` behavior with `DATABASE=prod` or with an unknown value. They would also ship different Production safety.

### F3 - Major - The distribution's function association has no rule for "no store"

- **Where:** Rule 15; "The KeyValueStore with `count`".
- **Problem:** `site.tf` always sets `key_value_store_associations = [store.arn]`, and `viewer-request.js` calls `cf.kvs()`. With the store gone, the association must be empty. The spec says nothing about it. It also doesn't say whether the function code must avoid calling `cf.kvs()` when the check is off. Nothing says what `password_store_arn` returns, or how the staging `output` that reads it behaves. The `moved` block's address is also not given: `password` to `password[0]`.
- **Why it matters:** An unguarded reference fails `terraform plan` for Production. Builders would also handle the output differently, for example `null` or `one()`.

### F4 - Major - Open Questions still unresolved and contradict the rules

- **Where:** Invariant 2 versus rule 6; Open Questions 1 to 3.
- **Problem:** Invariant 2 requires a script that rule 6 deletes, and "same output" conflicts with the new `/version.json` upload. The glossary term for `/version.json` is open. Rule 8 and invariant 2 can't both be tested as written.
- **Why it matters:** The builder can't tell whether staging output must be byte-identical. The builder also can't tell whether the staging deploy must now write `version.json`. Rule 8 says yes.

### F5 - Major - `/version.json` details are not set

- **Where:** Rule 8; "The upload script".
- **Problem:** The spec doesn't say what happens when `git` is unavailable or `describe` fails. It doesn't say what content type is set. The first sync uses `--cache-control no-cache` with `--exclude "assets/*"`, so the file is covered, but the invalidation `/*` ordering relative to the `version.json` upload isn't stated. A `-dirty` deploy is allowed with no guard. The file is written into `frontend/dist`, so a later build does not clean it.
- **Why it matters:** Builders would pick different failure behavior and a different content type, for example `application/json` versus S3's guess.

### F6 - Major - Warning and AWS-login behavior at startup are partly undefined

- **Where:** Rules 9 and 10; Seam 1.
- **Problem:** The warning is printed by `server.ts` at module top level, outside any exported function. Seam 1 says tests cover rules 9 to 13 through exported functions. The warning text, its output stream (`console.error` versus `console.log`), and its order against the login warning are not specified. Rule 13 ("the Lambda doesn't change") is listed as a unit test but has no stated test.
- **Why it matters:** The warning can't be tested at the stated seam. Builders would pick different streams and orders.

### F7 - Major - Production's `terraform destroy` guidance conflicts with the rule on state

- **Where:** Rule 16.
- **Problem:** The steps say to set `deletion_protection_enabled = false` and apply. That means editing `infra/envs/prod/main.tf`. It doesn't say whether to revert it afterward, or what to do about point-in-time recovery, which also shows in a half-destroyed state. The spec doesn't say what the docs say about the already-deleted resources when `destroy` fails.
- **Why it matters:** Builders would write different recovery steps.
