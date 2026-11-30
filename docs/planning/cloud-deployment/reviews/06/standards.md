# Standards review, ticket 06

Scope: api/dev/reset-local-db.ts, api/dev/seeds/write-todos-seed.ts, docs/structure.md.

## S1 (judgment, new, no severity class)

api/dev/seeds/write-todos-seed.ts:5-6, new file hunk.

Comment: "Reset Local Database and Seed Staging both call it, so a change to the Seed reaches both."

Rule: CODING_STANDARDS.md section 2, "Keep comments true", and the Speculative Generality smell.

Only Reset Local Database calls the function in this diff. Seed Staging is a GLOSSARY term, but no code for it exists yet. The comment is untrue today. docs/structure.md says "Reset Local Database calls it", so the two texts disagree. Fix: either name the planned caller as planned, or say only why the loop is shared ("one loop, so every caller of the Seed writes the same Todos").

## Clean

- Imports are in the right order, and the type import is correct.
- The file name is kebab-case.
- The function is an arrow function with a named export.
- Names are honest.
- The extraction is behavior-preserving.
- No ruling applies.
