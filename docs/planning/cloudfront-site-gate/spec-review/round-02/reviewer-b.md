# Spec review: reviewer b

## Paraphrase

I would git mv the CloudFront Function source to infra/modules/app/cloudfront-site-gate.js and point the templatefile() call in site.tf at it. I would turn infra/ into the workspace package @to-do-list/infra, with test, lint and typecheck scripts and copies of api's vitest, tsconfig and eslint configs, cut down. I would add infra to pnpm-workspace.yaml and to the root ESLint ignores. I would move the test to infra/tests/cloudfront-site-gate.test.ts with the same cases, names and renderTemplate. I would delete the old api folders. I would update docs/structure.md and infra/CLAUDE.md, and remove the observation. The result is two commits. terraform plan must show no change. The AWS name and the Terraform address stay.

## Findings

None
