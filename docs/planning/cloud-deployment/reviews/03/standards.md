# Standards review, ticket 03

No hard findings. The diff follows CODING_STANDARDS.md section 10 (fmt, prefix names), the comment rules, American English and straight quotes. No ruling applies. ADR-0004 and ADR-0005 are consistent with the diff (private bucket, OAC, KeyValueStore empty in Terraform).

## S1 (judgment, new, no severity class)
`bin/upload-staging-site.sh`, the first `aws s3 sync "$dist_dir/assets" ... --delete`.
Smell: Clever Code / "Don't program by coincidence". The comment says the assets go first so "the new index.html never names a file that isn't there yet". The `--delete` on the first sync removes the old build's assets before the new `index.html` is uploaded. Until the second sync finishes, the live old `index.html` can name deleted files. Visitors who load in that window get broken pages. Fix: drop `--delete` from the assets sync, and delete old assets in a last step. Or accept the short window and say so in the comment.

## S2 (judgment, new, no severity class)
`infra/modules/app/site.tf` (whole file). Possible Speculative Generality or Divergent Change against ADR-0006. The shared module now gives every environment a site, including `envs/dev`, which ADR-0006 says staging replaces. `terraform plan` in `envs/dev` would add a bucket and a distribution. Confirm that this is intended. If dev is destroyed, there is no issue.
