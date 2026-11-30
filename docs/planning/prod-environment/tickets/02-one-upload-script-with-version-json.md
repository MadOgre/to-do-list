# 02 - One upload script, with `/version.json`

**Status:** todo
**Blocked by:** 01
**Model:** opus
**Skills:** `domain-modeling` for the new line under **Version** in `GLOSSARY.md`, and the check of ADR 0009.
**Pattern:** `bin/upload-staging-site.sh`: copy the order of the steps (new assets, then `index.html`, then the invalidation, then the removal of old assets), and the cache headers. Don't copy: the fixed path `infra/envs/staging` and the fixed label `Staging:`.

## What to build

One upload script, `bin/upload-frontend.sh`, serves both Environments. The script takes `staging` or `prod` as its only argument. The argument chooses the folder in `infra/envs/` and the label of the last line. `pnpm deploy:staging` calls the script with `staging`, and still prints `Staging: <url>` as its last line. `bin/upload-staging-site.sh` goes away.

Each deploy writes `/version.json` with the `git describe --tags --always --dirty` value of the deployed code. The script writes `frontend/dist/version.json` before the sync, so the sync's `--delete` keeps the file. The file gets `Cache-Control: no-cache`, as `index.html` does. After this ticket, Staging serves `/version.json`.

With a wrong argument, the script prints the usage line, uploads nothing and exits with code 1.

The docs follow the code: every doc that names `bin/upload-staging-site.sh` names `bin/upload-frontend.sh` (`docs/local-development.md`, `docs/structure.md`, `infra/CLAUDE.md`, and the comment in `infra/envs/staging/main.tf`). `GLOSSARY.md` gets one line under **Version**: "The `version` in `/version.json` isn't a Todo's Version. It is the `git describe` value of the deployed code." The glossary gets no new term. The builder checks ADR 0009 against the code.

## Seam under test

Seam 2: the deployed Environments, seen over HTTPS and through `terraform plan`. A manual check after `pnpm deploy:staging` covers this ticket. No lower seam observes the result of the upload script without AWS.

## Do not

- Don't make a copy of the upload script for Production. Every fix then goes into two files.
- Don't write only the commit SHA, or only the tag, to `/version.json`. The developer wants the tag, and most deploys run commits with no tag.
- Invariant 2: `pnpm deploy:staging` (root `package.json`) keeps its three steps, the upload order, the cache headers and its last line, `Staging: <url>`. The new `/version.json` upload is the only new output.
- Invariant 3: Staging still asks for the Staging Password on every path, the pages and `/api/*`.

## Testing acceptance criteria

### Behavior

- [ ] **Rule 6**: One upload script, `bin/upload-frontend.sh`, serves both Environments. The script takes `staging` or `prod` as its only argument. `pnpm deploy:staging` calls the script with `staging`, and still prints `Staging: <url>` as its last line. `bin/upload-staging-site.sh` goes away.
- [ ] **Rule 7**: The upload script accepts exactly one argument, `staging` or `prod`. With any other argument, with no argument or with more than one, the script prints `Usage: bin/upload-frontend.sh staging|prod`, uploads nothing and exits with code 1.
- [ ] **Rule 8**: Each deploy, to Staging and to Production, writes `{ "version": "<git describe --tags --always --dirty>" }` to `/version.json`. A tagged release shows its tag, such as `v1.4.0`. A commit after a tag shows the tag, the distance and a short SHA, such as `v1.4.0-3-g1a448d0`. A commit before any tag shows a short SHA. Uncommitted changes add `-dirty` at the end. When `git describe` fails, the script stops with an error before it uploads anything. The file gets `Cache-Control: no-cache`, as `index.html` does.

## Acceptance criteria

- [ ] Seam 2, step 4: `bin/upload-frontend.sh` with a wrong argument prints the usage line and exits with code 1. This check needs no AWS login.
- [ ] Seam 2, step 5: `pnpm deploy:staging` still ends with `Staging: <url>`, and Staging still asks for the Staging Password on the pages and on `/api/*`. `pnpm deploy:staging` changes AWS, so it waits for the developer's yes.
- [ ] Seam 2, step 3, against Staging: `<Staging URL>/version.json` shows the `git describe` value of the deployed commit.
- [ ] No doc names `bin/upload-staging-site.sh`. `GLOSSARY.md` has the new line under **Version**.
- [ ] The commit checks in `docs/agents/verification.md` pass. A commit with no file that ESLint or TypeScript checks skips them.

## Notes

(Empty. `/forge:implement` adds notes here.)
