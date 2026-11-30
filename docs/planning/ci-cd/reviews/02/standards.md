# Standards review, ticket 02

S1 | judgment | new | - | .github/workflows/pr-checks.yml:1-3, 43-45, 56-58, 67 and .github/actions/setup-workspace/action.yml:1 | Multi-line comments in config files.
Rule: CODING_STANDARDS.md section 2, "Config files too ... A comment on an option says what each value means in one short line, not the reasoning behind the option." The comments give "why" (allowed by section 2), but run 2-3 lines and carry reasoning that docs/ci-cd.md already holds. Judgment because the rule's wording targets option comments. Fix: cut each to one line, and keep the reasoning in docs/ci-cd.md.

S2 | judgment | new | - | .github/workflows/pr-checks.yml:57-63 | terraform job repeats setup-node instead of using the shared setup action.
Possible Duplicated Code. It is deliberate (no pnpm install needed) and the comment explains the full history. Recommend leaving it.

No ADR contradicted (0003, 0011, 0012 hold: no AWS login, no secrets, contents: read). No American-English or quote issues found. docs/structure.md updated for new files.
