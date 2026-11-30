# Spec review: ticket 02, one upload script with `/version.json`

Diff: commit 3ee3b91 against base 1a448d0. Rulings: none.

## Findings

No findings.

## What I checked

- **Rule 6.** `bin/upload-staging-site.sh` is renamed to `bin/upload-frontend.sh`. `package.json:21` calls `bin/upload-frontend.sh staging`. The label `Staging` keeps the last line `Staging: <url>` (`bin/upload-frontend.sh:82`). The label for `prod` is `Production`, which matches SPEC.md line 117.
- **Rule 7.** `bin/upload-frontend.sh:11-24` rejects zero arguments, more than one argument, and any value other than `staging` or `prod`. The usage line is literal `Usage: bin/upload-frontend.sh staging|prod`. Exit code is 1. The check runs before `git describe`, before the write of `version.json` and before any Terraform or AWS call, so nothing is uploaded.
- **Rule 8.** `git -C "$repo_dir" describe --tags --always --dirty` runs under `set -euo pipefail`. A failure stops the script before any AWS call. The file is `{ "version": "<value>" }` in `frontend/dist/` before the sync with `--delete`, so the sync keeps the file. The second sync gives the file `no-cache`, as for `index.html`.
- **Invariant 2.** The upload order and the cache headers are not changed. The only new output is `version.json`.
- **Invariant 3.** The diff does not touch the CloudFront function. `api/cloudfront-function/viewer-request.js:85-88` sends a last segment with a dot to the bucket as it is, so `/version.json` reaches the bucket, behind the same password check.
- **Docs.** No file outside `docs/planning/` names `upload-staging-site`. The `infra/modules/app/site.tf` comment change is in scope ("every doc that names"). `GLOSSARY.md:70` has the exact line under **Version**. ADR 0009 agrees with the code.

## Not verifiable from the diff

The Seam 2 checks (steps 3, 4 and 5) are manual. Steps 3 and 5 need AWS. The ticket has no automated tests, as the agreed seam says, so the review has no tautological tests or seam drift to report.
