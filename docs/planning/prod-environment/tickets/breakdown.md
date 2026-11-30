# Breakdown: Production Environment

The spec has rules, not scenario tables. So each ticket lists the rules that it proves. Every rule from 1 to 17 is in exactly one ticket.

## Tickets

### 01 - Local tools accept `DATABASE=prod`

- **Blocked by:** None
- **What it delivers:** `pnpm dev` with `DATABASE=prod` reaches the real Production table in `us-east-1`, and prints the Production warning at each startup. For AWS, `DATABASE` chooses the table, and `pnpm dev` ignores `TODOS_TABLE`. The dev server refuses an unknown `DATABASE`. `pnpm invoke` accepts only `DATABASE=local`. The deployed Lambda doesn't change. The ticket also updates `.env.example`, ADR 0008, `docs/adding-and-removing-resources.md`, `api/CLAUDE.md`, and the `DATABASE` and `pnpm invoke` parts of `docs/local-development.md` and `docs/structure.md`.
- **Rules that it proves:** 9, 10, 11, 12, 13, 17.
- **Manual check that it owns:** seam 2, step 7 (`pnpm dev` with `DATABASE=prod` prints the warning line). The Production table doesn't have to exist for the warning.

### 02 - One upload script, with `/version.json`

- **Blocked by:** 01 (same-file chain only)
- **What it delivers:** `bin/upload-frontend.sh staging|prod` replaces `bin/upload-staging-site.sh`. `pnpm deploy:staging` calls the new script with `staging`, and Staging serves `/version.json`. A wrong argument prints the usage line and exits with code 1. The ticket also adds the `/version.json` line to `GLOSSARY.md`, checks ADR 0009, and renames the script in every doc.
- **Rules that it proves:** 6, 7, 8.
- **Manual check that it owns:** seam 2, steps 4 and 5, and step 3 against Staging. Invariants 2 and 3.

### 03 - Prefactoring: the module's password switch controls the store, and the table gets its protection variables

- **Blocked by:** 02 (same-file chain only)
- **What it delivers:** `infra/modules/app/` creates the KeyValueStore only when `basic_auth_enabled` is true, with a `moved` block for Staging's store. The module gets `deletion_protection_enabled` and `point_in_time_recovery_enabled`, both with the default `false`. Staging's plan lists only the store's move.
- **Rules that it proves:** None: prefactoring ticket. Rules 14 and 15 become observable in ticket 04.
- **Manual check that it owns:** seam 2, step 6. Invariant 1.
- **What it makes easier:** ticket 04 then only sets two variables to `true` and leaves the password check off. Ticket 04 touches no module file.

### 04 - `pnpm deploy:prod` puts Production live

- **Blocked by:** 02 (real: `deploy:prod` calls `bin/upload-frontend.sh prod`), 03 (real: Production needs no store and the protected table)
- **What it delivers:** `infra/envs/prod/main.tf`, `pnpm deploy:prod`, and the "Deploying Production" section with the steps to delete Production on purpose. The developer runs `pnpm deploy:prod`, and `https://todos.msemko.com` serves the app with no password. The ticket also checks ADRs 0006 and 0007, and names Production in `docs/structure.md`, `infra/CLAUDE.md`, `README.md` and the root `CLAUDE.md`.
- **Rules that it proves:** 1, 2, 3, 4, 5, 14, 15, 16.
- **Manual check that it owns:** seam 2, steps 1, 2 and 3 against Production. The first `terraform apply` in `infra/envs/prod/` waits for the developer's yes.

## Blocking edges

```
01 -> 02 -> 03 -> 04
            02 ------> 04
```

- **Real edges:** 02 blocks 04, and 03 blocks 04.
- **Same-file chains:**
  - 01 -> 02: both change `docs/local-development.md` and `docs/structure.md`. 01 changes the `DATABASE` and `pnpm invoke` parts. 02 changes the upload script's name.
  - 02 -> 03: both change `infra/CLAUDE.md` and `docs/structure.md`. 02 renames the script. 03 says that the store exists only with the password check on.
  - 03 -> 04: the real edge also covers the shared `infra/CLAUDE.md` and `docs/structure.md`.

## Prefactoring

- **Ticket 03** is the one proposed prefactoring. It makes ticket 04 a new configuration that only sets variables, with no module change. Staging's plan proves that ticket 03 changes nothing for Staging.
- Ticket 02 also generalizes existing code, but it adds `/version.json`, so it is a real slice and not a prefactoring.

---

❓ **Q1** - **Granularity**: Is the size of the tickets right, or too coarse, or too fine?

➡️ Right. Ticket 01 has six rules, but they all go through one small seam (the `DATABASE` check and the client settings), with unit tests. Each other ticket has one manual check.

**Answer:**
Yes

---

❓ **Q2** - **Blocking edges**: Is each edge right? Does each ticket wait only for tickets that really block it?

➡️ Keep all the edges. The edges 01 -> 02 and 02 -> 03 exist only because of shared docs. Without them, 01, 02 and 03 could start at once. But parallel builders would then edit the same docs, and the merge would cost more than the wait.

**Answer:**
Yes

---

❓ **Q3** - **Merge or split**: Should any tickets be merged or split? Ticket 01 could split into "`DATABASE=prod` in the dev server" (rules 9 to 13) and "`pnpm invoke` accepts only `local`" (rule 17). Ticket 03 could merge into ticket 04.

➡️ No change. Rule 17 is a few lines in one file, with the same ADR 0008 and the same tests. Ticket 03 stays separate, because Staging's plan checks the module change before Production exists.

**Answer:**
Yes

---
