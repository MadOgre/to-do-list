# Standards review, ticket 04

S1 (hard, new): .github/workflows/deploy-staging.yml:1-47. CODING_STANDARDS.md section 2, "Config files too ... one short line, not the reasoning behind the option." The workflow has multi-line reasoning comments (lines 1-2, 4, 10-11, 18, 24, 27-28 etc.), and several explain why, not what, at length. Shorten to one line each. Also the infra/account/main.tf header and policy comments run 2-3 lines of reasoning (judgment, since .tf is code, not config).

S2 (judgment, new): .github/workflows/deploy-staging.yml:33-34 and pr-checks.yml:68. Duplicated Code: terraform_version 1.16.5 in two workflows. Two copies is below the rule of three; note only.

S3 (judgment, new): docs/ci-cd.md, first-time setup, before step 3. Two blank lines after step 2 (stray). Minor formatting.

S4 (judgment, new): infra/account/main.tf:84, 110. Repo name "MadOgre/to-do-list" is hardcoded in the trust policy and in docs. Acceptable (ADR 0011 names it); no action.

Checked and clean: the ADR 0011 policy shape (service list, iam only on tdl-*, matches the real role names tdl-<env>-api-role), the ADR 0004 exclusion of cloudfront-keyvaluestore, the trust policy on environment:staging, docs/structure.md and CLAUDE.md updates, and American spelling and straight quotes. No ruling applies.
