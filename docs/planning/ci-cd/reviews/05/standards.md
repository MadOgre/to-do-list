# Standards review, ticket 05

No hard findings. Two judgment calls. All provenance is new.

## S1 (judgment, new): comment names an unexplained "rule 21"
`.github/workflows/deploy-staging.yml:31`, hunk `@@ -28,18 +28,27 @@`.
Comment: "A re-run of an old commit skips, so Staging never goes behind master (rule 21)."
CODING_STANDARDS.md section 2 ("Config files too"): a config comment says what a value means in one short line, not the reasoning. Also "rule 21" points at a spec that a reader of the workflow can't find (Mysterious Name). Suggest: drop "(rule 21)", or name the file (docs/ci-cd.md).

## S2 (judgment, new): unused `commit` on the deploy variant
`infra/deploy-decision/deploy-decision.ts:8-11`, hunk `@@ -0,0 +1,32 @@`.
`DeployDecision.commit` is never read by `decide-staging-deploy.ts` (only the test asserts it). Possible Speculative Generality. Also the name `DeployDecision` next to `SkipDecision` reads as the whole decision, not one variant. Suggest: `DeployOutcome`/`SkipOutcome` or drop `commit`.

## Checked, no finding
- Import order, arrow functions, `interface` for object shapes, named exports, and `.ts` extensions are right (and lint covers most).
- `shortCommit` comment explains why. Fine.
- Missing env vars crash early (matches the "Crash early" principle).
- Docs and structure.md updated as CLAUDE.md requires.
- No ruling or ADR 0010 conflict seen.
