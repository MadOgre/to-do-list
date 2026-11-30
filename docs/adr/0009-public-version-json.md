# Each deploy writes a public `/version.json` with the `git describe` value

Each deploy, to Staging and to Production, writes `{ "version": "<git describe --tags --always --dirty>" }` to `/version.json` in the site. The file shows which code the site really serves, not only what a deploy says it did. A later rollback feature needs that check. The value is a tag such as `v1.4.0` for a tagged release, and a tag, a distance and a short SHA for any other commit. The repo is public, and the hashed file names in `assets/` already reveal the live commit, so the file reveals nothing new.

## Considered Options

- **The tag only** (rejected). Most deploys, and Staging normally, run commits with no tag. A tag-only file has no value for those, unless the deploy refuses untagged commits.
- **A random deploy ID, with the commit recorded privately** (rejected). It hides nothing while the repo is public.
- **No file** (rejected). The developer wants the future-proofing for a rollback feature now.

## Consequences

- If the repo becomes private, the file starts to reveal the live version. Revisit this decision then.
- A security fix on `master` that isn't deployed yet is visible by a comparison of `/version.json` with the repo. Deploy security fixes quickly.
