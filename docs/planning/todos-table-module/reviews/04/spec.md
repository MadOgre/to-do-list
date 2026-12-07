# Spec review: ticket 04, the resource template

Diff: commit d2416d9 on base 615538277552cce0242d6e52298efdb366a94afc. Rulings: none.

## Result

No findings. The diff meets the ticket.

## What I checked

- **Line-by-line comparison (acceptance criterion 1).** I compared the template's `articles-table.ts` (`docs/adding-and-removing-resources.md:52-73`) with `api/src/resources/todos/todos-table.ts:1-20`. The import, the interface, the comment, the `deployed` branch, the `UNKNOWN_DATABASE_MESSAGE` throw and the `tdl-${tableNamePart}-<resource>` name are the same. Only `Todos`/`todos`/`TODOS_TABLE` change to `Articles`/`articles`/`ARTICLES_TABLE`. Every imported name exists in `api/src/database/database.ts`.
- **Template, local.** With `DATABASE=local`, `readDatabase` returns `local`, and `articlesTable` returns `tdl-dev-articles` with the DynamoDB Local client from `databaseClient`. This is met.
- **Template, deployed.** With no `DATABASE`, `readDatabase` returns `deployed`. With `ARTICLES_TABLE=tdl-prod-articles`, `articlesTable` returns that name and `new DynamoDBClient()`, which uses the SDK's defaults. A missing `ARTICLES_TABLE` throws the DATABASE message, as the ticket asks. This is met.
- **Repository.** The repository no longer reads `ARTICLES_TABLE` and no longer makes its own client. It calls `articlesTable(readDatabase(process.env), process.env)` and wraps the client in `DynamoDBDocumentClient` (lines 83-97). This is met.
- **Section 7.** Section 7 no longer adds `ARTICLES_TABLE` to `.env.example` or `.env`. It says that `DATABASE` alone chooses the table and that only the deployed Lambda reads `ARTICLES_TABLE`, which Terraform sets (line 280). This is met.
- **Rest of the guide.** The places table no longer has the `.env.example` row. The tests paragraph (line 172), the "what catches mistakes" list (line 313) and removal step 4 (line 322) now agree with the ticket. No other part of the guide names `ARTICLES_TABLE` for local work.
- **Do not.** The diff adds no todos-only module and no single module for all tables. It adds no variable to `.env.example`, and it changes no Terraform file and nothing in section 6.
- **Scope.** The diff holds only Markdown. The only other change is the ticket's own status and notes. I found no scope creep.

## Testing acceptance criteria

Neither scenario has an automated test, because rule 14 has no seam. As the ticket asks, I checked both scenarios against the code. Both now hold.
