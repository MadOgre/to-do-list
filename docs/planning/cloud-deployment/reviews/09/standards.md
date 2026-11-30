# Standards review, ticket 09

No hard findings. Two judgment findings.

S1 | judgment | new | infra/envs/staging/main.tf:48-51 (import blocks comment)
Rule: CODING_STANDARDS.md section 2, "Keep comments true" and "Explain why, not what". The comment tells the history of the console resources ("The developer made these three", "The first apply"). After the first apply it is stale history, and the import blocks are one-time code. Possible fix: shorten the comment to the why, and remove the blocks in a later ticket (or note that in the ticket). Recommend leaving the wording if the developer wants the history kept until ticket 08.

S2 | judgment | new | infra/modules/app/domain.tf:32-34 (Duplicated Code)
`one(aws_acm_certificate.site[0].domain_validation_options)` appears three times. A local (`validation_option`) names it once. The change is small and plainer, but the current code is readable, so it is optional.

Checked and clean: American spelling, straight quotes, ruling 09 (the lookup of the zone, and Terraform owns its records), ADR 0006 (staging only), docs updates that CLAUDE.md requires (`docs/structure.md`, `infra/CLAUDE.md`). Not in this diff: the `Name = "ToDoList Staging"` tag from ruling 09. That is a spec matter, not a standards matter.
