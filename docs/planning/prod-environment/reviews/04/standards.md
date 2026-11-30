# Standards review, ticket 04

Scope: 8 files. Most of the diff follows CODING_STANDARDS.md and the ADRs. No hard findings.

S1 (judgment, new): docs/structure.md ~line 490. The prod/ entry lists main.tf with a "├──" branch although it is the only child. Staging's tree does not list .terraform.lock.hcl either, so check the tree style against staging. Cosmetic.

S2 (judgment, new): docs/structure.md ~line 69. The upload-frontend.sh description lines are re-wrapped unevenly (the second line is longer than the others). Cosmetic.

S3 (judgment, new): infra/envs/prod/main.tf duplicates the backend, provider and module blocks of envs/staging/main.tf (Duplicated Code). Each env is a separate Terraform root by design (ADR 0007), so recommend leaving it.

No ADR contradicted. American English and straight quotes hold.
