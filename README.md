# to-do-list

A to-do list web app: a React + TypeScript frontend on Vite, with Mantine, React Router, React Query, axios and SCSS, and a TypeScript API on AWS Lambda behind an HTTP API, deployed with Terraform.

## Prerequisites

- **Node 26.** It's pinned in `.nvmrc`, so [fnm](https://github.com/Schniz/fnm) or nvm picks it up.
- **pnpm through corepack.** Run `corepack enable` once. On Windows, remove any global pnpm first (`npm rm -g pnpm`), then run `corepack enable` in an admin prompt.
- **Java 17 or newer,** for DynamoDB Local, which `pnpm dev` starts. On WSL and Linux, `bin/setup-local-deps.sh` installs Java and DynamoDB Local, and WebKit for `pnpm test:e2e`.
- **For the API's AWS parts:** the AWS CLI and Terraform 1.16.

## Quick start

```sh
git clone <repo-url> to-do-list
cd to-do-list
pnpm install
bin/setup-local-deps.sh        # WSL and Linux; other systems: see docs/local-development.md
cp .env.example .env   # in Windows cmd: copy .env.example .env
pnpm db:reset                  # once
pnpm dev
```

The frontend opens at **<http://localhost:9000>**, and the API runs at **<http://localhost:3000>**. Full details, on every OS: [docs/local-development.md](docs/local-development.md).

## Scripts

Run them from the repo root.

| Command | Does |
| --- | --- |
| `pnpm dev` | Starts the frontend's and the API's dev servers side by side |
| `pnpm db:reset` | Resets the local todos table in DynamoDB Local to the six Demo Todos. Never touches AWS |
| `pnpm build` | Type-checks and builds both packages, into `frontend/dist/` and `api/dist/` |
| `pnpm typecheck` | Type-checks the API and the shared package, `common/` |
| `pnpm lint` | Runs ESLint on the root's own files, then in each package |
| `pnpm test` | Runs the unit tests (Vitest) of the API and the frontend, with no AWS and no browser |
| `pnpm test:integration` | Runs the API's database code against a DynamoDB Local that it starts and stops itself, on port 8001 and in memory. `pnpm dev` can keep running |
| `pnpm test:verbose` | Runs the same tests, and lists every test by name, with no output cut short |
| `pnpm test:e2e` | Runs the end-to-end tests (Playwright) in headless WebKit, against the frontend, the API and DynamoDB Local, in their own table. Stop `pnpm dev` first. A failed test leaves a screenshot in `e2e/test-results/`, and `pnpm test:e2e --video` also leaves a video of it. Setup: [End-to-end tests](docs/local-development.md#end-to-end-tests) |
| `pnpm deploy:staging` | Builds every package, deploys the staging environment with `terraform apply`, then uploads the site |
| `pnpm deploy:prod` | Builds every package, deploys Production with `terraform apply`, then uploads the site. It asks no extra question |

Each package has its own scripts too, such as `pnpm preview` in `frontend/` and `pnpm invoke` in `api/`.

## Caveats

- **Ports 9000 and 3000 are fixed.** If one is taken, its server stops with an error rather than moving to another port.
- **One OS per checkout.** `node_modules` holds binaries for a single OS, so don't install from both Windows and WSL in the same folder.

## More

- [docs/local-development.md](docs/local-development.md): setup on every OS, running both servers, and what local runs don't imitate
- [docs/structure.md](docs/structure.md): what every folder and file is for
- [docs/adding-and-removing-resources.md](docs/adding-and-removing-resources.md): every place an API resource touches, with code templates
- [docs/logging.md](docs/logging.md): the API's logs, and how to follow one request through them
- [CODING_STANDARDS.md](CODING_STANDARDS.md): the coding rules for the whole repo
- [frontend/GUIDE.md](frontend/GUIDE.md): two of the frontend's designs, and where the project came from
- [GLOSSARY.md](GLOSSARY.md): the project's terms
