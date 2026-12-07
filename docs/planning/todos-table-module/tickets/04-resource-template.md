# 04 - The template for a new Resource uses the module's pattern

**Status:** done
**Blocked by:** 01
**Model:** opus
**Skills:** None
**Pattern:** `api/src/resources/todos/todos-table.ts` and `api/src/database/database.ts`: copy how the todos table name asks the database part for the client and the sign-in need, builds its name from `tdl-<name>-<resource>`, and reads its own variable for the deployed database. Don't copy anything that names todos or `TODOS_TABLE`. `docs/adding-and-removing-resources.md`, sections 2 and 7: keep their structure, voice and code-block style.

## What to build

A developer who adds a Resource by the guide to adding a resource gets code that follows ADR 0008 and ADR 0018. The template's articles Resource:

- has an articles table name next to its Repository, built the same way as the todos table name. The table is `tdl-dev-articles`, `tdl-e2e-articles`, `tdl-staging-articles` or `tdl-prod-articles`. For the deployed database, the name comes from `ARTICLES_TABLE`, and a missing `ARTICLES_TABLE` throws `DATABASE must be local, e2e, staging or prod (see .env.example)`.
- has an articles Repository that asks the database part for its client, and no longer reads `ARTICLES_TABLE` itself.

Section 2 of the guide shows the articles table name and the new Repository. Section 7, the local settings, no longer adds `ARTICLES_TABLE` to `.env.example` or `.env`: `DATABASE` alone chooses the local table. Section 7 says that only the deployed Lambda reads `ARTICLES_TABLE`, from Terraform.

Read the rest of the guide for the parts that name `ARTICLES_TABLE` for local work. Examples are the tests section and the checklist at the end. Make those parts agree.

## Seam under test

None: rule 14 has no seam. The template's code lives in a Markdown file, so no automated test runs it. The code review verifies both scenarios, and checks the template against the todos table name file next to the Repository.

## Do not

- Don't make a todos-only module that the template copies. The articles table name uses the shared database part.
- Don't make one module for every Resource's table. Each Resource has its own table name file. Only the database part is shared.
- Don't add `ARTICLES_TABLE` or any other table variable to `.env.example`.
- Don't change Terraform or section 6 of the guide: the Lambda still gets `ARTICLES_TABLE` from Terraform.

## Testing acceptance criteria

### Rules 12 to 14: Seed Staging, the e2e run, pnpm dev:offline and the template each have one fixed place

- [x] **Template, local**: given an articles Resource built from the template, `DATABASE=local`; then table `tdl-dev-articles` in DynamoDB Local.
- [x] **Template, deployed**: given the same Resource, `DATABASE` not set, `ARTICLES_TABLE=tdl-prod-articles`; then table `tdl-prod-articles`, the SDK's defaults.

Both scenarios are in "Verified another way": tick each one when the code review checks it.

## Acceptance criteria

- [x] The code review compares the template's articles table name with the todos table name file, line by line. Only the Resource's name and variable differ.
- [x] No commit checks apply: the commit holds only Markdown.

## Notes

Base: 5b8f4cb621b2815a9b4f546b88e9238aa25dc0b9

Review (reviews/04/): 0 blocking findings, 2 non-blocking findings recorded, 0 deferred.
- Non-blocking: S1 (standards, judgment). The guide's `api/dev/reset-local-db.ts` row doesn't say that the reset takes its table name from the new Resource's table name. Ticket 03 changed the reset to `resetTable`, so the row may need a later update.
- Non-blocking: S2 (standards, judgment). The template Repository's comment "The table name chooses the table" could name `articles-table.ts`.
- The Spec reviewer compared the template's `articles-table.ts` with `todos-table.ts` line by line. Only the Resource's names and variable differ. The reviewer also checked both template scenarios in the code. Those boxes are ticked on that check.
- The builder put both template blocks into a temporary `api/src/resources/articles/` folder. The `api` type check and ESLint passed. The builder then deleted the folder.
