# Rulings

- 02: The CloudFront Function decodes the Basic credentials as UTF-8, so a correct non-ASCII Staging Password works. Overrides: nothing.
- 03: The shared `infra/modules/app` adds the site to every environment, dev too. Nobody runs `pnpm deploy:dev` before ticket 08, which removes dev. Overrides: nothing.
- 03: `scripts/check-infra.js` runs `terraform init -backend=false` in each folder before `terraform validate`, so an uninitialized module folder validates. Overrides: nothing.
- 03: The rerun after a failed invalidation "copies no changed file". The upload of `index.html` and the root files again with the same content meets it. Overrides: the SPEC scenario "A failed invalidation" ("the upload copies nothing new").
- 03: The CloudFront Function's source uses only the syntax that the `cloudfront-js-2.0` runtime supports: no destructuring and no `catch` without a variable. Node's `vm` doesn't prove the syntax, so `aws cloudfront test-function` on the deployed function checks it. Overrides: nothing.
