# Standards review, ticket 04

No hard findings. The ADR 0008 and 0018 rules hold: DATABASE alone chooses the table, no ARTICLES_TABLE in .env, and the Lambda reads it. The template code matches todos-table.ts.

S1 (judgment, new): docs/adding-and-removing-resources.md, row for `api/dev/reset-local-db.ts`. It says "delete its local table, create it again", but after 5b8f4cb the reset takes the table name from the module (`articlesTable`). The row doesn't say so, so a copier may hardcode the name (possible Duplicated Code). Fix: name `articlesTable` in the row.

S2 (judgment, new): same file, repository snippet comment "The table name chooses the table and its client". Possible Mysterious Name: the module `articles-table.ts` does the choosing. Rewrite: "articles-table.ts chooses ...".
