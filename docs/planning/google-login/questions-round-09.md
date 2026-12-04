# Round 9 questions: the cleanup

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

Your round 8 answer adds a cleanup of the Demo Owner's Todos in Staging and locally. While planning it, Claude found that `pnpm seed:staging` would delete other Users' Todos after this feature.

❓ **Q1** - **What Seed Staging deletes**: Should `pnpm seed:staging` delete only the Todos of `SEED_OWNER_ID` and of `"demo-owner"`, and leave every other User's Todos?

**Today**, `pnpm seed:staging` scans the whole Staging table and deletes every Todo, then writes the Demo Todos (`deleteEveryTodo` in `api/dev/seed-staging.ts`). That is safe today, because every Todo belongs to `"demo-owner"`.

**After this feature**, Staging holds the Todos of every person on the test list, such as a client. A run of `pnpm seed:staging` would delete their Todos too.

- **A. Delete only the Todos whose `owner_id` is `SEED_OWNER_ID` or `"demo-owner"`, then write the Demo Todos under `SEED_OWNER_ID`.** Other Users' Todos stay. The first run after this feature also cleans up the Demo Owner's Todos in Staging. The warning text names the two owner IDs.
- **B. Keep deleting every Todo.** The warning says that every User's Todos go.

➡️ A.

**Answer:**
A

---

❓ **Q2** - **How the cleanup runs**: Should the cleanup be one step in the feature's closing checklist, with Production left as it is?

With Q1's A, no new code is needed:

- **Locally:** `pnpm db:reset` deletes the whole local table and creates it again, so the Demo Owner's Todos are gone after the first reset with `SEED_OWNER_ID`.
- **Staging:** one run of `pnpm seed:staging` after the deploy deletes the Demo Owner's Todos (Q1, A).
- **Production:** your round 8 answer names Staging and local. Round 2, Q10 decided to leave the Demo Owner's Todos in Production, unseen. That decision stays.

- **A. Yes: two steps in the closing checklist, `pnpm db:reset` locally and `pnpm seed:staging` after the Staging deploy. Production keeps its Demo Owner's Todos.**
- **B. Also delete the Demo Owner's Todos in Production,** with a new script or a manual step. This replaces round 2, Q10's decision.

➡️ A.

**Answer:**
A

---
