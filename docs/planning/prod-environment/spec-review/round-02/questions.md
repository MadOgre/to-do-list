# Spec review round 2 questions

When you finish, tell Claude in chat that the answers are done.
Write "yes" to accept the recommended answer.

❓ **Q1** - **What should Staging's plan show after the KeyValueStore gets `count`?**: Invariant 1 says that `terraform plan -lock=false` in `infra/envs/staging/` shows "No changes" after any change to `infra/modules/app/`. Rule 15 gives the store a `count`, so the store's address in the state changes from `aws_cloudfront_key_value_store.password` to `aws_cloudfront_key_value_store.password[0]`. A `moved` block keeps Staging's store, so AWS changes nothing. But until a `terraform apply` in `infra/envs/staging/` writes the new address to the state, the plan lists the move and says "0 to add, 0 to change, 0 to destroy", not "No changes". The builder can't run that apply without your yes.

What should invariant 1 accept?

- A. Staging's plan shows 0 to add, 0 to change and 0 to destroy. The store's move is the only entry that the plan may list. The next `pnpm deploy:staging` writes the move to the state, and from then on the plan shows "No changes".
- B. As A, but the builder asks for your yes and runs `terraform apply` in `infra/envs/staging/` right after the change, so the plan shows "No changes" before the PR.
- C. Keep "No changes" as written, and drop the `moved` block. Terraform then deletes Staging's store and creates a new, empty store, and you put the Staging Password in again.

➡️ A. The move changes nothing in AWS, and the plan proves it with 0 to add, 0 to change and 0 to destroy. The next Staging deploy records the move with no extra step.

**Answer:**
A

---

❓ **Q2** - **How should the docs handle the site bucket when you delete Production on purpose?**: Rule 16 gives the steps to delete Production: set `deletion_protection_enabled = false`, run `terraform apply`, then run `terraform destroy`. The site bucket (`aws_s3_bucket.site` in `infra/modules/app/site.tf`) has no `force_destroy` and no versioning. So `terraform destroy` also fails at the site bucket while the bucket holds the built frontend. The steps as written don't delete Production.

What should happen?

- A. The docs add one step before `terraform destroy`: empty the site bucket with `aws s3 rm s3://<bucket> --recursive`, with the bucket name from `terraform output -raw site_bucket_name`. The module doesn't change.
- B. The module sets `force_destroy = true` on the site bucket, for both Environments. `terraform destroy` then deletes the bucket with its files. Staging's plan shows one change.
- C. Leave the steps as they are. The docs say that `terraform destroy` stops at the bucket too, and give no further step.

➡️ A. The bucket holds only the built frontend, which any deploy can upload again, so emptying the bucket loses nothing. A keeps Staging's plan clean (invariant 1). `force_destroy` also lets a mistaken destroy delete the site with no stop.

**Answer:**
A

---
