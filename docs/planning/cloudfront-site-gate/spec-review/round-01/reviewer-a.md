# Spec review: reviewer a

Reviewer a returned this report in its final message and didn't write the file. The author copied the report here.

## Paraphrase

I would move `api/cloudfront-function/viewer-request.js` to `infra/modules/app/cloudfront-site-gate.js` with `git mv`. I would change the `templatefile()` path in `infra/modules/app/site.tf`. I would make `infra/` a pnpm workspace package, `@to-do-list/infra`, with `package.json` (scripts `test`, `lint` and `typecheck`), `vitest.config.ts`, `tsconfig.json` and `eslint.config.js`. I would move the test to `infra/tests/cloudfront-site-gate.test.ts` with the same `describe` and `it` names, and point it at the new file. I would delete the old `api/` folders. I would update `docs/structure.md`, `infra/CLAUDE.md` and the comments in the moved files, and remove the observation. The work goes in two commits. `terraform plan` must show no change in Staging and Production.

## Findings

### F1 - Major - Is the function file linted, and by which config?

The spec doesn't say whether the new `infra/` lint must also lint `cloudfront-site-gate.js`, or whether the root `eslint .` covers `infra/`.

### F2 - Major - Gaps in the `tsconfig` include and the file's JS type-checking

The spec doesn't say whether the typecheck must cover the function file.

### F3 - Major - Which `.tf` and root checks change?

The spec doesn't say whether `check-infra.js` or `check:dev-start` refer to the old path or list the workspace packages, or whether `docs/structure.md` needs the new package files.

### F4 - Major - Two commits, but the first one's check state is unstated

The spec doesn't say which commit holds the comments in the moved files, or whether a doc check can fail on the first commit.

### F5 - Major - The "same names" rule is not observable by a named seam

Nothing says how to observe that the root `pnpm test` runs the new package, for example with `pnpm test:verbose`.

### F6 - Major - Lockfile and CI effects of the new package are vague

The spec doesn't list the `infra` package's dependencies, or its `private`, `type`, `engines` and `name` fields.
