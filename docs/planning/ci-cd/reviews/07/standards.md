# Standards review, ticket 07

No hard findings. Two judgment calls.

S1 (judgment, new) infra/deploy-decision/decide-promote.ts:140, hunk "writeSummary".
Smell: Clever Code. A template literal sits inside the `??` fallback of another template literal. CODING_STANDARDS.md section 1 says to prefer a named variable over a nested expression. Fix: name `const productionTagLine = decision.existingTag ?? \`${decision.newTag} (new, pushed after the deploy passes)\`` before the call.

S2 (judgment, new) infra/tests/deploy-decision.test.ts, 12 places.
Smell: Duplicated Code. `now: new Date("2026-12-03T15:00:00Z")` repeats in every Promote test. Fix: one `const now = ...` at the top of the describe block. Leave the UTC-date test alone, since it needs its own value.

Checked and clean: comments explain why; American spelling and straight quotes hold; ADR-0010 is not contradicted (the Promote still rebuilds Staging's commit); no ruling applies.
