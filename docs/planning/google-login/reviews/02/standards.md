# Standards review, ticket 02

No hard findings. Two judgment calls.

S1 (judgment, new): `api/tests/database/invoke-event.test.ts:1`. The new file adds a new test for `api/dev/invoke-event.ts`. CODING_STANDARDS.md section 7: "`api/tests/` has the same folders as `api/src/`." `dev/` is not in `src/`, and `database/` has no link to the code under test. The test sits in a folder that does not match its subject. Fix: move it to `api/tests/dev/invoke-event.test.ts`, if the developer accepts a mirror folder for `dev/`.

S2 (judgment, new): `api/dev/invoke-event.ts:2`. The comment "A sample event is parsed JSON, so it can hold anything." is vague (Comments as deodorant, section 2). It does not say why the generic `<Event extends { requestContext?: object }>` is needed. Fix: say in one line that the generic keeps the event's own type, or drop the generic and the comment.

Checked and clean: `.env.example` comment is one line with a placeholder. Imports are sorted. No typographic quotes. American spelling. The docs and `structure.md` are updated.
