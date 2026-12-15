# Folder structure

A map of this repo: what each folder and file is for. It shows what exists today, not plans. Update it whenever a file or folder is added, moved or removed. Files that repeat (one per component, one per planning round) are described by their pattern instead of listed one by one. Terms such as Page, Shared Component, API Function and API Hook are defined in `GLOSSARY.md`.

Generated files aren't listed: `node_modules/` (installed packages), `dist/` (build output, including the zip Terraform uploads), Playwright's `e2e/test-results/` and `e2e/playwright-report/` (test output), Terraform's `.terraform/` folders (downloaded providers) and the local state file in `infra/bootstrap/`. All are gitignored.

```
to-do-list/
├── .gitattributes          makes git store every text file with LF (Linux) line endings, so Windows
│                           checkouts don't produce noisy diffs
├── .gitignore              what git leaves out: installed packages, build output, local env overrides
│                           (*.local, .env), DynamoDB Local's folder (api/.dynamodb-local/) and
│                           metadata file (api/dynamodb-local-metadata.json), editor and OS files, and
│                           Terraform's working folders,
│                           state files, variable files, crash logs and saved plans
├── .env.example            the API's settings (including SEED_OWNER_ID) that pnpm dev, pnpm invoke, pnpm db:reset and pnpm seed:staging read,
│                           with their values; committed
├── .env                    your own copy of .env.example; gitignored
├── .nvmrc                  pins Node 26 for version managers such as fnm and nvm
├── package.json            the workspace's root: pinned Node (engines) and pnpm (packageManager), the
│                           scripts that run in each package that has them (pnpm dev, build,
│                           typecheck, lint, test, and test:verbose, which lists every test by
│                           name), pnpm test:e2e (the e2e package's Playwright tests), pnpm verify
│                           (the full check before a PR: install, lint, typecheck, build, test and
│                           the Terraform checks), pnpm check:dev-start (pnpm dev starts and stops),
│                           pnpm db:reset (the API's Reset Local Database), pnpm seed:staging (the
│                           API's Seed Staging), pnpm deploy:staging
│                           (build every package, terraform apply in infra/envs/staging,
│                           bin/build-frontend.sh staging, then bin/upload-frontend.sh staging),
│                           pnpm deploy:prod (the guard, then the same four steps for Production,
│                           in infra/envs/prod, with no extra question), and
│                           the tools every package shares
│                           (TypeScript, ESLint and its plugins)
├── pnpm-workspace.yaml     which folders are the workspace's packages, and the install scripts pnpm
│                           skips (esbuild's and @parcel/watcher's), with why each is safe to skip,
│                           and the catalog: the one version of each dependency that two or more
│                           packages list, as "catalog:" (TypeScript locked to one exact version)
├── pnpm-lock.yaml          the exact version of every installed package; written by pnpm, committed
├── tsconfig.base.json      the TypeScript settings every package shares
├── eslint.config.base.js   the lint rules every package shares: quotes, commas, semicolons, indent,
│                           spaces inside object braces and after async, destructuring, arrow functions, the import
│                           and export order (through eslint-plugin-perfectionist) and named exports only
├── eslint.config.js        lints the root's own files (such as eslint.config.base.js) with those rules;
│                           each package has its own eslint.config.js
├── README.md               the quick start: prerequisites, install and run, the scripts, the docs
├── CLAUDE.md               instructions for AI coding agents: the code map (pointers to the CLAUDE.md
│                           in frontend/, api/, common/, e2e/ and infra/), where issues, specs and domain docs live,
│                           and the working rules for this repo (workflow, keep the build green, AWS
│                           and Terraform, review until clean, grilling sessions)
├── CODING_STANDARDS.md     the coding rules for the whole repo: readable code, comments, the principles
│                           for evaluating code (The Pragmatic Programmer, Refactoring), TypeScript, and
│                           the rules of each package; lint enforces some of them, review checks the rest
├── GLOSSARY.md             the project's terms and the synonyms to avoid, in five sections: the
│                           source layout, data access, the API, the to-do list, and the operations
│                           on Todos, one name for each through every layer
│
├── .claude/
│   └── settings.json       shared Claude Code project settings: enables the official Figma plugin, so
│                           the design can be read from the Figma file
├── .github/
│   ├── actions/
│   │   └── setup-workspace/action.yml   the steps every PR Check and deploy job runs after the checkout: pnpm
│   │                                    (packageManager) and Node (engines) in the root
│   │                                    package.json's versions, then pnpm install --frozen-lockfile
│   ├── rulesets/
│   │   └── master.json     the ruleset on master: a PR for every change, the six PR Checks green on
│   │                       the newest push, the branch up to date, merge commits only, no bypass;
│   │                       GitHub doesn't read it by itself: see docs/ci-cd.md, first-time setup
│   └── workflows/
│       ├── pr-checks.yml   the PR Checks: on each PR into master, six jobs at the same time (lint,
│       │                   typecheck, build, unit-tests, terraform, e2e), each its own check; a new
│       │                   push cancels the checks that still run; see docs/ci-cd.md
│       ├── deploy-staging.yml   the Staging deploy: on each push to master, pnpm deploy:staging with
│       │                   no prompt, in the GitHub environment staging, signed in to AWS through
│       │                   OIDC; one deploy at a time; a re-run of a commit that isn't the newest
│       │                   master skips before the AWS login; see docs/ci-cd.md
│       └── promote.yml     Promote, named Deploy Production in the Actions tab: the Run workflow
│                           button deploys Staging's commit, or does a Rollback one release back
│                           from what /version.json shows ("One release back"), or to the
│                           Production Tag in the text field ("The tag below"), to Production with
│                           pnpm deploy:prod and no prompt, in the GitHub environment production,
│                           signed in to AWS through OIDC; one Production deploy at a time; a refusal
│                           fails the run before the AWS login; a new Production Tag is pushed only
│                           after the deploy passes; see docs/ci-cd.md
├── .vscode/
│   ├── extensions.json     recommends the ESLint extension when the folder is opened in VS Code
│   └── settings.json       shared workspace settings: 2-space indentation, ESLint fixes on save
│                           instead of a formatter, and the workspace's own TypeScript version
├── bin/
│   ├── setup-local-deps.sh   installs Java (with apt), DynamoDB Local (into api/.dynamodb-local/),
│   │                         WebKit's system libraries (with Playwright's install-deps) and the
│   │                         WebKit browser for pnpm test:e2e, if they are missing; WSL and
│   │                         Ubuntu only. Run it after
│   │                         pnpm install. No package.json script runs it
│   ├── build-frontend.sh   the step of pnpm deploy:staging and pnpm deploy:prod after terraform
│   │                         apply; takes staging or prod: builds the React front end again with vite
│   │                         build, with VITE_COGNITO_DOMAIN and VITE_COGNITO_CLIENT_ID from
│   │                         infra/envs/<environment>'s outputs cognito_domain and cognito_client_id
│   ├── guard-deploy-prod.sh   the first step of pnpm deploy:prod: runs git fetch origin master, then
│   │                         refuses (message, exit 1, nothing changed in AWS) when the fetch fails, the
│   │                         working folder has uncommitted or untracked files (ignored files don't
│   │                         count), or HEAD isn't part of origin/master
│   └── upload-frontend.sh   the last step of pnpm deploy:staging and pnpm deploy:prod; takes staging
│                             or prod: writes frontend/dist/version.json with the git describe value, uploads
│                             frontend/dist/ to the Environment's site bucket with aws s3 sync --delete
│                             (assets/ cached for a year, index.html and version.json no-cache),
│                             invalidates /* on the distribution and prints the site's URL; reads
│                             the bucket, the distribution and the URL from infra/envs/<environment>'s
│                             outputs
├── scripts/                the root's check scripts, plain JavaScript that Node runs on every OS
│   ├── check-dev-start.js  pnpm check:dev-start: starts pnpm dev without the agent variables, waits
│   │                       for ports 9000 and 3000, then stops every process it started by process ID
│   └── check-infra.js      the Terraform checks of pnpm verify: fmt and validate, only when the branch
│                           changes infra/ compared with master
│
├── docs/
│   ├── structure.md        this file
│   ├── local-development.md   how to run the app on your machine, and what that doesn't imitate
│   ├── sign-in-setup.md    the manual steps of the Google sign-in, once for the project: the two
│   │                       Google Cloud projects and their OAuth clients, the client secrets in
│   │                       Parameter Store, the Production project's publishing, Cognito's values
│   │                       in frontend/.env.local, and the cleanup of the Demo Owner's Todos
│   ├── ci-cd.md            how the GitHub Actions workflows work: the PR Checks, what each one runs,
│   │                       and what a failed check shows; the ruleset on master, what to do in an
│   │                       emergency; the Staging deploy; Promote; and the first-time setup
│   ├── logging.md          how the API's two logs work and how to follow one request through both
│   ├── adding-and-removing-resources.md   every place a resource touches, the steps to add or
│   │                                      remove one, and a code template for each file
│   ├── adr/                architecture decision records, one per decision: NNNN-<decision>.md
│   │   ├── 0001-mantine-components-with-scss-modules.md   Mantine provides the UI components, and
│   │                                                       custom styles stay in SCSS modules, using
│   │                                                       Mantine's Sass helpers
│   │   ├── 0002-dynamodb-local-for-local-work.md   local work uses DynamoDB Local, not Docker and
│   │   │                                           not the AWS dev table
│   │   ├── 0003-e2e-tests-against-the-real-api.md   the e2e tests drive the real frontend, API and
│   │                                                DynamoDB Local, in their own table, tdl-e2e-todos
│   │   ├── 0004-staging-password-in-cloudfront-keyvaluestore.md   a CloudFront Function checks the
│   │   │                                                          Staging Password, which lives in a
│   │   │                                                          CloudFront KeyValueStore; superseded
│   │   │                                                          by ADR 0013
│   │   ├── 0005-private-bucket-behind-one-cloudfront-url.md   a private bucket that only CloudFront
│   │                                                          reads, with the site and the API on
│   │                                                          one CloudFront URL
│   │   ├── 0006-staging-is-the-only-cloud-environment.md   Staging replaces dev as the only cloud
│   │   │                                                   Environment; superseded by ADR 0007
│   │   ├── 0007-staging-and-production-are-the-cloud-environments.md   Staging and Production are the
│   │   │                                                               cloud Environments, each a folder
│   │   │                                                               in infra/envs/ with its own state
│   │   ├── 0008-database-chooses-the-aws-table.md   for AWS, DATABASE chooses the table, and the local
│   │   │                                            tools can reach Production
│   │   ├── 0009-public-version-json.md   each deploy writes a public /version.json with the git
│   │   │                                 describe value
│   │   ├── 0010-promote-button-rebuilds-stagings-commit.md   a Promote button deploys Production by
│   │   │                                                     building again the commit that Staging
│   │   │                                                     runs; Production Tags are a record
│   │   ├── 0011-ci-signs-in-to-aws-through-oidc-roles.md   CI signs in to AWS through OIDC roles in
│   │   │                                                   infra/account/, with no AWS key in GitHub
│   │   ├── 0012-master-ruleset-with-no-bypass.md   the ruleset on master requires a PR and the PR
│   │   │                                           Checks, has no bypass, and lives in the repo
│   │   │                                           as JSON
│   │   ├── 0013-staging-protected-by-the-sign-in.md   Staging is protected by the sign-in, not by a
│   │   │                                              password; replaces ADR 0004; changed by
│   │   │                                              ADR 0019
│   │   ├── 0014-api-gateway-checks-every-token.md   API Gateway's JWT authorizer checks every
│   │   │                                            token; Lambda has no token code
│   │   ├── 0015-cognito-sub-is-the-owner.md   the Cognito sub is each Todo's Owner
│   │   ├── 0016-cloudfront-free-flat-rate-plan.md   both distributions on CloudFront's Free
│   │   │                                            flat-rate plan; superseded by ADR 0017
│   │   ├── 0017-cloudfront-pay-as-you-go-with-a-budget-alert.md   CloudFront stays pay-as-you-go,
│   │   │                                                          and the monthly budget alert is
│   │   │                                                          the only cost guard
│   │   ├── 0018-local-table-names-are-constants.md   the local table names are constants, and
│   │   │                                             DATABASE=e2e chooses the e2e table; only the
│   │   │                                             deployed Lambda reads TODOS_TABLE
│   │   └── 0019-staging-allowlist-in-a-cognito-trigger.md   a Cognito trigger checks the Staging
│   │                                                        Allowlist, because Google's Testing
│   │                                                        mode lets any account in; changes
│   │                                                        ADR 0013
│   ├── agents/
│   │   ├── domain.md       tells AI coding agents to read GLOSSARY.md and the ADRs before exploring,
│   │   │                   and to use the glossary's terms
│   │   ├── issue-tracker.md   tells AI coding agents that issues and specs are markdown files under
│   │   │                      docs/planning/, how they're laid out, and that each feature folder
│   │   │                      starts from the developer's INTENT.md, with its template
│   │   ├── triage-labels.md   maps the agent skills' triage roles to the issue files' status labels
│   │   └── verification.md    what to check before a commit (lint and type checks on the committed
│   │                          files) and before a PR (pnpm verify and pnpm check:dev-start)
│   ├── architecture-review/   one report per architecture review, and the progress record of all of them
│   │   ├── architecture-review-2026-12-04.html   six candidates for deeper modules, with their ratings
│   │   ├── architecture-review-2026-12-08.html   a copy of the 2026-12-04 report, updated after candidate 1 shipped
│   │   └── progress.md     the status of each candidate, which feature works on it, and a dated log
│   ├── code-audit/         one file per audit of the whole repo: code-audit-<date>.md
│   │   └── code-audit-2026-11-24.md   46 issues found: 33 fixed, 13 closed after discussion, and
│   │                                  none left unfixed. A summary on top, then the working record
│   └── planning/           one folder per feature: its planning record
│       ├── <feature>/INTENT.md          the goal, definition of done, constraints and acceptance
│       │                                criteria, in the developer's own words
│       ├── <feature>/questions-round-NN.md   one per grilling round: its questions and the answers.
│       │                                Earlier features name them round_N_questions.md
│       ├── <feature>/decisions.md       every decision of the grilling session
│       ├── <feature>/SPEC.md            the spec derived from the intent and the grilling rounds.
│       │                                Earlier features name it spec.md
│       ├── <feature>/tickets/NN-<ticket>.md   one per ticket. Earlier features keep them in issues/
│       ├── next-work.md        the handout: where the open work stands, the plan, and each open item
│       ├── dynamodb-local/     running the API against DynamoDB Local, with no AWS
│       ├── mantine-install/    installing Mantine and its Sass helpers
│       └── todo-list-mvp/      the to-do list from the Figma design. Also has design/: the Figma
│                               screenshots (1.png … 4.png), STYLEGUIDE.md (layout widths, colors,
│                               typography) and FIGMA.md (the Figma file's link and frame IDs, and the
│                               sizes and colors measured from it, so Figma needn't be queried again)
│
├── frontend/               the React app, as the package @to-do-list/frontend
│   ├── package.json        its libraries (React, Mantine, React Router, React Query, axios, the sign-in libraries
│   │                       oidc-client-ts and react-oidc-context, the shared schemas from common/), its tools
│   │                       (Vite and its plugins, Sass, the React lint plugins, Vitest, jsdom and
│   │                       Testing Library), and its scripts: dev, build, typecheck, lint, preview, test
│   ├── GUIDE.md            two of the frontend's designs (errors from the API, barrels and lazy-loaded
│   │                       routes), and where the project came from
│   ├── CLAUDE.md           for AI coding agents: the frontend's data flow and where to find each part
│   ├── index.html          the HTML page Vite serves and builds from. Sets the favicon and the "Todo
│   │                       app" title, loads Josefin Sans from Google Fonts, applies the stored or OS
│   │                       color scheme before the app loads (Mantine's ColorSchemeScript, inlined),
│   │                       holds the root element and loads src/main.tsx
│   ├── .env                environment variables for every mode: VITE_API_BASE_URL, the base URL of
│   │                       the shared axios instance, is /api. Override it in a gitignored .env.local.
│   │                       A comment names VITE_COGNITO_DOMAIN and VITE_COGNITO_CLIENT_ID, which
│   │                       only .env.local sets
│   ├── vite.config.ts      Vite config: the React plugin, the checker plugin that shows TypeScript and
│   │                       ESLint errors during pnpm dev, the dev server on localhost and fixed port
│   │                       9000, the proxy that sends /api to the API's dev server on port 3000, the
│   │                       injection of Mantine's Sass helpers into every SCSS file, and the @/ alias
│   ├── vitest.config.ts    the unit tests' config: vite.config.ts merged with the test settings (the
│   │                       files in tests/, jsdom, fake Cognito values, the setup file, mocks cleared
│   │                       before each test)
│   ├── eslint.config.js    starts from eslint.config.base.js and adds typescript-eslint's type-aware
│   │                       rules, the React Hooks and React Refresh rules, and browser globals
│   ├── tsconfig.json       only references the two configs below, so tsc -b checks both
│   ├── tsconfig.app.json   extends tsconfig.base.json for the app code in src/ and the tests in tests/: browser libraries,
│   │                       bundler module resolution, JSX, unused-code checks and the @/ alias
│   ├── tsconfig.node.json  extends tsconfig.base.json for vite.config.ts and vitest.config.ts, which run in Node
│   ├── public/
│   │   └── favicon-32x32.png   the design's 32×32 favicon, served as is
│   ├── src/
│   │   ├── main.tsx        the entry point. Loads Mantine's styles, then the global styles, and
│   │   │                   renders the app with the Mantine provider (the theme, its CSS variables
│   │   │                   resolver, and the color scheme starting from the OS setting), the pop-up
│   │   │                   messages, the React Query provider, the sign-in's AuthProvider, the router
│   │   │                   and React Query Devtools (development only)
│   │   ├── routes.tsx      every route, in React Router's data mode: the Home Page at /, behind
│   │   │                   SignInRequired, the Sign-in Page at /sign-in, the SignInCallback Page
│   │   │                   at /auth/callback, and the NotFound Page for anything else
│   │   ├── query-client.ts the React Query client. A 401 from any request ends the session, with no
│   │   │                   pop-up message. Its MutationCache shows a red pop-up message for every
│   │   │                   other failed change, with the text from api/error-text.ts
│   │   ├── vite-env.d.ts   types the environment variables, and makes reading an undeclared one a
│   │   │                   type error
│   │   ├── api/
│   │   │   ├── api-client.ts   the shared axios instance that the API Functions use, with its base URL
│   │   │   │                   from VITE_API_BASE_URL. Each request carries the stored User's access
│   │   │   │                   token as Authorization: Bearer <token>
│   │   │   ├── error-text.ts   the text that people see for each error outcome of the API, and
│   │   │   │                   getErrorText, which reads the outcome from a failed request's error body
│   │   │   ├── todos.ts        the Todo API Functions, one request each: list, create, set completed,
│   │   │   │                   delete, clear Completed
│   │   │   └── index.ts        barrel for the API Functions, getErrorText and the shared axios instance
│   │   ├── api-hooks/
│   │   │   ├── todos.ts        the Todo API Hooks: one query and four mutations. Each mutation
│   │   │   │                   refreshes the Todo list when it settles, whether it worked or failed
│   │   │   └── index.ts        barrel for the API Hooks
│   │   ├── auth/
│   │   │   ├── session-end.ts      endSession, which deletes the stored User after a failed renewal or
│   │   │   │                       a 401, and useSessionEnded, which tells a Page that it happened
│   │   │   ├── user-manager.ts     the one UserManager of oidc-client-ts, with Cognito's settings from
│   │   │   │                       VITE_COGNITO_DOMAIN and VITE_COGNITO_CLIENT_ID: the scopes, the
│   │   │   │                       automatic renewal, and the stored User in localStorage
│   │   │   ├── use-sign-in-status.ts   useSignInStatus: loading, signed in or signed out. It renews an
│   │   │   │                           expired access token with the refresh token first
│   │   │   ├── use-sign-out.ts     useSignOut: clears the query cache, revokes the refresh token (5
│   │   │   │                       seconds at most), deletes the stored User and goes to Cognito's /logout
│   │   │   └── index.ts        barrel for the sign-in
│   │   ├── components/     the Shared Components, one folder each: <Name>/<Name>.tsx and its scoped
│   │   │   │               styles in <Name>/<Name>.module.scss
│   │   │   ├── CardFooter/     the strip at the bottom of a Page's card, under a top border, with
│   │   │   │                   the link that leads on to another Page
│   │   │   ├── NewTodoInput/   "Create a new todo…" with a decorative circle. On Enter it creates the
│   │   │   │                   trimmed, non-empty title, and clears once the create succeeds
│   │   │   ├── PageLayout/     what every Page shares: the background image for the color scheme and
│   │   │   │                   layout, the "TODO" header with the theme toggle, and the column width.
│   │   │   │                   A Page can put more controls before the theme toggle
│   │   │   ├── PageLoader/     the PageLayout with a Loader where the card goes, while the sign-in
│   │   │   │                   library loads the stored User
│   │   │   ├── SignInRequired/ shows its children to a signed-in person, and sends a signed-out
│   │   │   │                   person to /sign-in, with the text when the session ended
│   │   │   ├── SignOutButton/  the header's "Sign out" text button on the to-do screen
│   │   │   ├── ThemeToggle/    a moon in light and a sun in dark, switching the color scheme
│   │   │   ├── TodoRow/        a round check in a clickable gutter, and the title, struck through when
│   │   │   │                   Completed
│   │   │   ├── TodoFilters/    the All, Active and Completed filters, with the selected one in blue
│   │   │   ├── TodoFooter/     the card's footer: the "items left" count, the filters (from the small
│   │   │   │                   breakpoint up) and Clear Completed
│   │   │   ├── UserAvatar/     the signed-in User's first letter in a circle, with the name and the
│   │   │   │                   email in its tooltip
│   │   │   └── index.ts        barrel for the Shared Components
│   │   ├── images/
│   │   │   ├── bg-{mobile,desktop}-{light,dark}.jpg   the design's header backgrounds, one per color
│   │   │   │                                          scheme and layout, used by PageLayout's SCSS module
│   │   │   ├── icon-{moon,sun,check,cross}.svg   the design's icons: the theme toggle's moon and sun,
│   │   │   │                                     the Completed check, and the ✕ for deleting
│   │   │   ├── icon-google.svg   Google's four-color "G", on the Sign-in Page's button
│   │   │   └── index.ts        barrel for the images imported from TypeScript
│   │   ├── pages/          the Pages, one folder each: <Name>/<Name>.tsx and, when it has styles,
│   │   │   │               <Name>/<Name>.module.scss
│   │   │   ├── Home/       in the PageLayout: the new-todo input, the Todo rows and footer in a
│   │   │   │               card (with the filters in a card of their own below the small
│   │   │   │               breakpoint), and a hidden Restore Demo Todos link that waits for a new use. Asks before deleting or clearing.
│   │   │   │               Shows an error alert if the Todos can't be loaded
│   │   │   ├── NotFound/   shown for any unknown URL: in the PageLayout, a card with a link back to
│   │   │   │               the Todo list
│   │   │   ├── PrivacyPolicy/ the Privacy Policy Page at /privacy: in the PageLayout, a card with
│   │   │   │               the short policy. Needs no sign-in. Its footer link reads "Back to todos"
│   │   │   │               (to /) for a signed-in person, and "Back to sign in" (to /sign-in) for
│   │   │   │               the rest
│   │   │   ├── SignIn/     the Sign-in Page at /sign-in: in the PageLayout, a card with "Sign in" and
│   │   │   │               "Continue with Google", which sends the browser to Cognito's Google
│   │   │   │               sign-in, and a footer with a link to /privacy. Shows a failed sign-in's text once. A signed-in person goes on to /
│   │   │   ├── SignInCallback/ the Page at /auth/callback, where Cognito sends the browser back: the
│   │   │   │               library ends the sign-in, then the Page goes to /, or to /sign-in with
│   │   │   │               the error text
│   │   │   └── index.ts    barrel for the Pages
│   │   ├── styles/
│   │   │   ├── global.scss     global styles for every Page, loaded once in main.tsx after Mantine's
│   │   │   │                   base styles: the page's own background color
│   │   │   ├── _mantine.scss   Mantine's Sass helpers (rem, the breakpoints and the hover,
│   │   │   │                   smaller-than, larger-than, light, dark, rtl and ltr mixins), copied
│   │   │   │                   from Mantine's "Usage with Sass" guide. vite.config.ts injects it into
│   │   │   │                   every SCSS file as mantine. Its breakpoints must match the theme's
│   │   │   └── _text-button.scss   the text-button mixin: a transparent Mantine Button cut down to its
│   │   │                           text, as the footer's filters and Clear Completed are drawn
│   │   ├── theme/
│   │   │   ├── theme.ts        the Mantine theme from the style guide: Blue 500 as the primary color,
│   │   │   │                   Josefin Sans and the design's 5px radius, plus the CSS variables resolver
│   │   │   │                   that sets the design's light and dark colors, the check gradient and the
│   │   │   │                   card shadow
│   │   │   ├── theme.module.scss   theme-wide overrides of Mantine components, attached through
│   │   │   │                       classNames in theme.ts: Button labels centered on their capitals, and
│   │   │   │                       cards in the design's card color
│   │   │   └── index.ts        barrel for the theme and its CSS variables resolver
│   │   └── types/          shared types, one file per type and the types derived from it
│   │       ├── sign-in-page-state.ts   the navigation state that asks the Sign-in Page for a text
│   │       ├── todo.ts         the Todo type and the two request bodies' types, from common/
│   │       ├── todo-filter.ts  which Todos the list shows: all, active or completed
│   │       └── index.ts        barrel for the shared types
│   └── tests/              the unit tests (Vitest, in jsdom), with the same folders as src/
│       ├── setup.ts        runs before each test file: jest-dom's matchers, the cleanup after each
│       │                   test, and a stand-in for window.matchMedia, which jsdom lacks
│       ├── pages/
│       │   └── Home.test.tsx   the Home Page: the Restore Demo Todos link doesn't show
│       ├── test-utils/
│       │   └── render.tsx  render: renders a component in MantineProvider with the app's theme, in
│       │                   Mantine's test mode (no transitions, no portals)
│       ├── components/     a <Name>.test.tsx for TodoRow, NewTodoInput, TodoFilters and TodoFooter,
│       │                   each rendered and clicked like a user
│       └── api/
│           └── error-text.test.ts  getErrorText: the text for each error body, and the fallback
│
├── api/                    the API's code, as the package @to-do-list/api
│   ├── package.json        its libraries (Powertools Logger, the AWS SDK's DynamoDB client and document
│   │                       client, DynamoDB Toolbox, zod, the shared schemas from common/), its tools
│   │                       (esbuild, Express, nodemon, Node and Lambda types, typescript-eslint,
│   │                       Vitest), and its scripts: dev (runs dev:server, the API's dev server, and
│   │                       dev:db, DynamoDB Local on port 8000 with telemetry off, side by side),
│   │                       typecheck, lint,
│   │                       invoke, db:reset, seed:staging, bundle, build, test, test:integration
│   ├── tsconfig.json       extends tsconfig.base.json with the settings for Node code; covers src/,
│   │                       dev/, tests/ and the two Vitest configs
│   ├── vitest.config.ts    the unit tests' config: the files in tests/, Node, mocks cleared before
│   │                       each test
│   ├── vitest.integration.config.ts   the integration tests' config: the *.integration.test.ts files in
│   │                       tests/, with a DynamoDB Local started and stopped around them
│   ├── eslint.config.js    starts from eslint.config.base.js and adds typescript-eslint's type-aware
│   │                       rules and Node globals
│   ├── .dynamodb-local/    DynamoDB Local, from bin/setup-local-deps.sh, and its tables in data/;
│   │                       gitignored
│   ├── dynamodb-local-metadata.json  DynamoDB Local's installation ID and telemetry flag, which
│   │                       DynamoDB Local writes when it runs; gitignored
│   ├── CLAUDE.md           for AI coding agents: the request path and where to find each part
│   ├── routes.json         the one list of the API's routes (method, path, handler name);
│   │                       infra/modules/app/ makes one API Gateway route from each entry
│   ├── src/
│   │   ├── index.ts                  the function's entry point: Lambda calls index.handler, which is the
│   │   │                             router's handler
│   │   ├── router/                   runs for every request
│   │   │   ├── router.ts             checks at startup that every route in routes.json has a route handler,
│   │   │   │                         then sends each request to its route handler and writes one log line
│   │   │   │                         with the request's outcome
│   │   │   ├── routes.ts             HttpMethod (the methods a route can use); loads routes.json, and
│   │   │   │                         checks each entry at startup with a zod schema: a known method, a
│   │   │   │                         path and a handler name
│   │   │   ├── handler-registry.ts   re-exports every route handler, under the name routes.json uses
│   │   │   └── logger.ts             the one Powertools Logger the whole function writes with
│   │   ├── database/
│   │   │   └── database.ts       the database part, which names no Resource: readDatabase reads DATABASE
│   │   │                         and returns local, e2e, staging or prod, deployed when DATABASE is
│   │   │                         absent, or throws "DATABASE must be local, e2e, staging or prod (see
│   │   │                         .env.example)"; databaseClient gives a new DynamoDBClient and whether
│   │   │                         an AWS sign-in is needed: DynamoDB Local on port 8000, with fake
│   │   │                         credentials, for local and e2e, us-east-1 and a sign-in for staging
│   │   │                         and prod, the SDK's defaults for deployed
│   │   ├── route-handler-tools/      what a route handler uses to read the request and write the response
│   │   │   ├── route-handler.ts      RouteHandler (the shape every route handler has) and Result (what a
│   │   │   │                         route handler returns)
│   │   │   ├── outcome-codes.ts      every outcome a request can end with, as used in the logs; the error
│   │   │   │                         codes come from common/
│   │   │   ├── json-body.ts          readJsonBody: reads a request body as JSON and checks it against a
│   │   │   │                         schema from @to-do-list/common, or gives the 400 result
│   │   │   ├── owner.ts              readOwnerId: the request's Owner, the sub claim of the token that API
│   │   │   │                         Gateway's JWT authorizer (or the dev server) puts in the event
│   │   │   └── responses.ts          json, noContent and errorResult (a failed request's whole result, with
│   │   │                             the error body): build HTTP responses
│   │   └── resources/                one folder per resource
│   │       └── todos/
│   │           ├── make-todos-repository.ts   makeTodosRepository: the Repository on the table that it
│   │           │                         gets: the todos table and the Todo entity (DynamoDB Toolbox), and
│   │           │                         creates, lists, changes and deletes one Owner's Todos
│   │           ├── todos-repository.ts   the API's Repository: makeTodosRepository on the table of
│   │           │                         todosTable, for the database that readDatabase reads, at import time
│   │           ├── todos-table.ts        todosTable: the todos table's name, client and sign-in need for a
│   │           │                         database; tdl-dev-todos for local, tdl-<database>-todos for the
│   │           │                         others, and TODOS_TABLE for deployed, where a missing or empty
│   │           │                         one throws the DATABASE message
│   │           ├── todo-id.ts            checks a Todo ID: 1 to 64 letters, digits or hyphens
│   │           └── route-handlers/       one file per route
│   │               ├── list-todos.ts             GET /api/todos: the Owner's Todos, newest first
│   │               ├── create-todo.ts            POST /api/todos: checks the body, makes the ID (a version
│   │               │                             7 UUID), writes the Todo and returns it with 201
│   │               ├── set-todo-completed.ts     PATCH /api/todos/{todo_id}: sets completed if the version
│   │               │                             is the stored one, and returns the Todo; 409 for a stale
│   │               │                             version
│   │               ├── delete-todo.ts            DELETE /api/todos/{todo_id}: 204, also when there's no
│   │               │                             such Todo
│   │               └── clear-completed-todos.ts  DELETE /api/todos?completed=true: deletes every Completed
│   │                                             Todo
│   ├── dev/                the tools that run only on your machine, never in Lambda
│   │   ├── server.ts       the local dev server: an Express app that plays API Gateway's part, calls
│   │   │                   the router in src/router/router.ts, stops unless DATABASE is local, e2e,
│   │   │                   staging or prod, with staging or prod warns when you're not logged in to AWS
│   │   │                   (checked with the database part's client), and with prod warns at each
│   │   │                   startup that it changes Production's real data
│   │   ├── aws-credentials-error.ts  isCredentialsError: true for the AWS errors that say the login is
│   │   │                   missing or rejected; server.ts and seed-staging.ts use it to print their
│   │   │                   "Not logged in to AWS" message
│   │   ├── dev-auth.ts     the dev server's token step: readToken reads the Authorization header's
│   │   │                   token (sub and exp, no signature check) and returns its claims or the 401
│   │   │                   {"message":"Unauthorized"}; devAuth checks DEV_AUTH, which allows only e2e,
│   │   │                   and only with a table in DynamoDB Local
│   │   ├── invoke.ts       runs the built function (dist/index.mjs) with a sample event and a
│   │   │                   stand-in Lambda context, as the Owner SEED_OWNER_ID names; stops unless DATABASE is local
│   │   ├── invoke-database.ts  checkInvokeDatabase: throws "pnpm invoke runs only with DATABASE=local
│   │   │                   (see .env.example)" for invoke.ts unless DATABASE is local
│   │   ├── invoke-event.ts  withOwner: puts SEED_OWNER_ID into a sample event's claims as sub; throws "SEED_OWNER_ID
│   │   │                   must be set in the root .env (see .env.example)" when it is missing or empty
│   │   ├── local-context.ts  the stand-in Lambda context that server.ts and invoke.ts pass
│   │   ├── server-database.ts  serverDatabase: the dev server's DATABASE check; returns local, e2e,
│   │   │                   staging or prod through readDatabase, and throws "DATABASE must be local,
│   │   │                   e2e, staging or prod (see .env.example)" for the deployed database too
│   │   ├── dynamodb-local.ts  starts a DynamoDB Local on a port, on disk or in memory, waits for it and
│   │   │                   stops it, for the integration tests; withDynamoDbLocal runs one step with it,
│   │   │                   for Reset Local Database and pnpm invoke
│   │   ├── reset-local-db.ts  Reset Local Database (pnpm db:reset): deletes the local todos table
│   │   │                   that DATABASE chooses (tdl-e2e-todos for e2e, tdl-dev-todos for local,
│   │   │                   staging and prod) in DynamoDB Local, creates it again and writes the Seed
│   │   │                   under SEED_OWNER_ID; a missing SEED_OWNER_ID, then a missing or unknown
│   │   │                   DATABASE, stops it before DynamoDB Local starts; never AWS; starts and
│   │   │                   stops DynamoDB Local if it isn't running; exports resetTable and
│   │   │                   resetTodosTable, which a test runs with fake clients
│   │   ├── seed-staging.ts  Seed Staging (pnpm seed:staging): checks the AWS login and the table
│   │   │                   tdl-staging-todos, asks for exactly yes, then deletes the Todos of SEED_OWNER_ID
│   │   │                   and "demo-owner" and writes the Seed under SEED_OWNER_ID; exports seedStaging (with injected clients and input), the warning, the delete and the confirmation step,
│   │   │                   which returns "Stopped. Nothing changed." for anything but exactly yes
│   │   ├── seeds/
│   │   │   ├── seed-owner.ts  seedOwnerId: returns SEED_OWNER_ID, or throws "SEED_OWNER_ID must be set in the
│   │   │   │               root .env (see .env.example)" when it is missing or empty
│   │   │   ├── todos.ts    DEMO_TODOS: the six Demo Todos of the Seed, with fixed IDs
│   │   │   └── write-todos-seed.ts  writeTodosSeed(documentClient, tableName, ownerId): writes every Demo Todo
│   │   │                   under ownerId and returns how many it wrote; Reset Local Database and Seed Staging call it
│   │   └── sample-events/  sample API Gateway events for pnpm invoke, one folder per resource.
│   │       │               The dev server doesn't restart when one changes
│   │       └── todos/      one file per route, and the bad requests: create-todo-invalid-body.json
│   │                       and clear-completed-todos-missing-query.json
│   └── tests/              the unit tests (Vitest, in Node), with the same folders as src/. No unit test
│       │                   reaches DynamoDB. The *.integration.test.ts files run apart, against DynamoDB Local
│       ├── fixtures/
│       │   ├── events.ts   makeEvent: a whole API Gateway event, with the token's sub claim, from the parts a route handler reads
│       │   ├── dynamodb-local-setup.ts   the integration tests' global setup: a DynamoDB Local in memory on
│       │   │                 port 8001, started before the tests and stopped after them
│       │   └── integration-database.ts   makeTestTodosTable: an empty todos table for one integration test, in that
│       │                     DynamoDB Local
│       ├── database/
│       │   ├── database.test.ts   readDatabase refuses an old, a wrongly cased and an empty DATABASE
│       │   ├── aws-credentials-error.test.ts   the AWS login check: credentials that can't load or that
│       │   │                 AWS rejects count as not logged in, other AWS errors don't
│       │   ├── dev-auth.test.ts   the token step: a valid token gives its claims; no header, an expired
│       │   │                 token, a non-token, and a token with no sub or exp give the 401; DEV_AUTH=e2e acts as
│       │   │                 e2e-user; any other DEV_AUTH value throws, and so does e2e with a table in AWS
│       │   ├── dynamodb-local.integration.test.ts   withDynamoDbLocal: starts and stops its own DynamoDB
│       │   │                 Local, also after a failed step, and leaves one that already runs
│       │   ├── invoke-database.test.ts   pnpm invoke accepts only local; e2e, staging, prod and a
│       │   │                 missing DATABASE throw
│       │   ├── invoke-event.test.ts   pnpm invoke's Owner: SEED_OWNER_ID becomes the event's sub; a missing
│       │   │                 or empty one throws
│       │   ├── seed-owner.test.ts   the Seed's Owner: SEED_OWNER_ID, and its error when missing or empty
│       │   ├── seed-staging.test.ts   Seed Staging's warning, its delete (only SEED_OWNER_ID's and demo-owner's
│       │   │                 Todos), and its confirmation step: only exactly yes continues, anything else prints
│       │   │                 "Stopped. Nothing changed."; and the whole run: the owner check comes before the
│       │   │                 warning, the yes and any table change
│       │   ├── server-database.test.ts   the dev server's DATABASE check: local, e2e, staging and prod
│       │   │                 pass; no DATABASE (the deployed database) and an unknown value throw
│       │   ├── reset-local-db.test.ts   Reset Local Database: the Seed goes under SEED_OWNER_ID's owner; a
│       │   │                 missing or empty one stops before the table changes; the table for
│       │   │                 local, e2e and staging; a missing DATABASE stops it, also with a
│       │   │                 TODOS_TABLE; a missing SEED_OWNER_ID is reported before a missing DATABASE
│       │   └── write-todos-seed.test.ts   the Seed writes the six Demo Todos under the given Owner
│       ├── router/
│       │   ├── router.test.ts   the router: the response, the outcome log line, a crash, an unknown route, and no
│       │   │                 unused handler in the registry
│       │   └── routes.test.ts   the routes list: the removed POST /api/demo-todos/restore stays out
│       └── resources/
│           └── todos/
│               ├── make-todos-repository.integration.test.ts   the Repository against DynamoDB Local: no
│               │                 write over an existing Todo, newest first, a stale version, not found,
│               │                 clearing in batches, and two Owners who can't reach each other's Todos
│               ├── todo-id.test.ts   isValidTodoId: the IDs it accepts and refuses
│               ├── todos-table.test.ts   the todos table for each environment: the name, the endpoint,
│               │                     the region and the sign-in need for local, e2e, staging, prod
│               │                     and deployed; a leftover TODOS_TABLE is ignored; a missing or
│               │                     empty TODOS_TABLE for deployed throws the DATABASE message
│               └── route-handlers/   one <name>.test.ts per route handler, with the repository
│                                     replaced by vi.mock
│
├── common/                 the shared contract, as the package @to-do-list/common: the zod schemas
│   │                       that api/ and frontend/ both import. No build of its own: esbuild, Vite
│   │                       and Node read its TypeScript as it is
│   ├── package.json        its library (zod), its lint tools, its scripts (typecheck, lint), and
│   │                       exports, which points to src/index.ts
│   ├── tsconfig.json       extends tsconfig.base.json with no Node or browser types, because both
│   │                       sides run this code
│   ├── eslint.config.js    starts from eslint.config.base.js and adds typescript-eslint's type-aware
│   │                       rules
│   ├── CLAUDE.md           for AI coding agents: where to find each schema
│   └── src/
│       ├── index.ts        the package's one entry point: re-exports every schema and type
│       ├── error-body.ts   the body of every API error ({ outcome, message }) and its outcome codes
│       └── todos.ts        the Todo, and the bodies of POST /api/todos and PATCH /api/todos/{todo_id}
│
├── e2e/                    the end-to-end tests, as the package @to-do-list/e2e: Playwright drives the
│   │                       real frontend, API and DynamoDB Local in headless WebKit, in the table
│   │                       tdl-e2e-todos
│   ├── package.json        its tool (Playwright), its lint tools, and its scripts (typecheck, lint,
│   │                       test:e2e, which pnpm test leaves out)
│   ├── tsconfig.json       extends tsconfig.base.json with Node types; covers tests/,
│   │                       check-ports-free.ts, fake-cognito.ts, fixtures.ts, playwright.config.ts and
│   │                       run-tests.ts
│   ├── eslint.config.js    starts from eslint.config.base.js and adds typescript-eslint's type-aware
│   │                       rules and Node globals
│   ├── playwright.config.ts   WebKit only, one worker, no retries, a trace and a screenshot for a failed
│   │                          test (and a video with --video), the list reporter (in CI also the
│   │                          github and html reporters), and the
│   │                          webServer: the port check, then pnpm db:reset && pnpm dev with
│   │                          DATABASE=e2e (tdl-e2e-todos), DEV_AUTH=e2e and the fake Cognito values, which
│   │                          fails at once if pnpm dev already runs
│   ├── run-tests.ts        the test:e2e script: turns --video into E2E_VIDEO for the config, then runs
│   │                       playwright test with the other arguments
│   ├── check-ports-free.ts the webServer's first step: stops the run before the reset while a server
│   │                       answers on port 9000, 3000 or 8000, also a pnpm dev that is still starting
│   ├── fake-cognito.ts     the fake Cognito domain and client ID that the run gives the React front end
│   ├── fixtures.ts         the test function that every spec file imports: before each test it deletes
│   │                       every Todo through the API, and it gives createTodo (Active or Completed).
│   │                       Each test starts with a stored User in localStorage, unless it sets
│   │                       signedIn: false. accessTokenExpiresIn sets the access token's expiry,
│   │                       and userProfile the name and the email in the stored User's profile
│   ├── CLAUDE.md           for AI coding agents: how a run starts its servers, and where to find each part
│   └── tests/
│       ├── access-token.spec.ts   each todos request carries the stored User's access token
│       ├── avatar.spec.ts   the avatar: the first letter of the name or the email, its accessible
│       │                    name and its tooltip, a blank name, and an emoji
│       ├── complete-and-delete-todos.spec.ts   completing Todos (the check, the strike-through, a
│       │                                       reload) and deleting them (the dialogs, Clear Completed)
│       ├── continue-with-google.spec.ts   "Continue with Google" and the callback: the trip to Cognito,
│       │                                  the return, the failed sign-ins with their text, and a
│       │                                  signed-in person on the callback
│       ├── create-todos.spec.ts   creating Todos: on top, the title's spaces cut off, a blank title,
│       │                          and the 500-character limit
│       ├── failed-automatic-renewal.spec.ts   a failed renewal before the access token expires
│       │                                      ends the session on the to-do screen
│       ├── failed-renewal.spec.ts   a failed renewal of an expired access token ends the session:
│       │                            Cognito's error answer, a network error, and on /privacy
│       ├── failures.spec.ts   a change that fails with a server error or a network failure, and a
│       │                      list that fails to load, with page.route
│       ├── not-found.spec.ts   the NotFound Page: "Page not found" for an unknown URL, and the link
│       │                       back to the list
│       ├── privacy-policy.spec.ts   the Privacy Policy Page: the short policy with and without a
│       │                            sign-in, the Sign-in Page's footer link, and the "Back" links
│       ├── see-the-list.spec.ts   seeing the list: the filters, the empty messages, the count of
│       │                          items left, and the filters' place on a phone and a desktop
│       ├── sign-in-page.spec.ts   the Sign-in Page: a signed-out person on / goes there, an unknown
│       │                          address needs no sign-in, a signed-in person goes on to /, and a
│       │                          new User's empty list
│       ├── sign-out.spec.ts   "Sign out": the revoke request, the trip to /logout and back to the
│       │                      Sign-in Page, a failed or hanging revoke, and / after signing out
│       ├── stale-changes.spec.ts   a change to a Todo that another tab changed or deleted first,
│       │                           with two tabs against the real API
│       ├── stay-signed-in.spec.ts   a reload and a new tab stay signed in, and an expired access token
│       │                            is renewed first
│       ├── theme.spec.ts   the theme: it starts in the OS's color scheme, and the user's choice
│       │                   lasts after a reload
│       └── unauthorized-response.spec.ts   a 401 from the API ends the session, for the list and for
│                                           a change, with no pop-up message
│
└── infra/                  Terraform, one folder per separate configuration, and the package
    │                       @to-do-list/infra for the CloudFront Function's test, the deploy:prod guard's test,
    │                       the email forwarder's test and the deploy decision module.
    │                       Each has its own state and is planned and applied on its own.
    │
    ├── CLAUDE.md           for AI coding agents: each configuration, and which resource holds which
    │                       setting
    │
    ├── package.json        the package @to-do-list/infra, for the CloudFront Function's test: its tools
    │                       (Node types, typescript-eslint, Vitest) and its scripts: typecheck, lint,
    │                       test. It has no dev and no build
    ├── tsconfig.json       extends tsconfig.base.json with the settings for Node code; covers
    │                       deploy-decision/, tests/, vitest.config.ts and the email forwarder's
    │                       forwarder.mjs (checkJs, for its JSDoc types), not the CloudFront
    │                       Functions' files and not the forwarder's index.mjs
    ├── vitest.config.ts    the unit tests' config: the files in tests/, Node, mocks cleared before
    │                       each test
    ├── eslint.config.js    starts from eslint.config.base.js and adds typescript-eslint's type-aware
    │                       rules for .ts files, and Node globals; lints the function's file too, and
    │                       skips the .terraform/ folders
    ├── deploy-decision/    the deploy decision module, which decides before AWS what a deploy run deploys
    │   ├── deploy-decision.ts   the decision from facts that the workflow gathers: a Staging deploy whose
    │   │                   commit isn't the newest master skips, with the summary that names master;
    │   │                   Promote's "Staging's commit" deploys the last passed Staging deploy's commit,
    │   │                   or refuses with the message of rule 11, and names the next Production Tag
    │   │                   (UTC date) for a commit with none; "The tag below" deploys the commit of
    │   │                   the Production Tag in the text field, with no new tag, or refuses with the
    │   │                   message of rule 20; "One release back" deploys the Production Tag just
    │   │                   before the one in /version.json (by date, then number), with no new tag,
    │   │                   or refuses
    │   ├── decide-staging-deploy.ts   the Staging deploy workflow runs it with Node before the AWS login:
    │   │                   reads COMMIT and NEWEST_MASTER_COMMIT, writes the skip summary to the run's
    │   │                   summary, and the outcome (deploy or skip) to the step's outputs
    │   └── decide-promote.ts   the Promote workflow runs it with Node before the AWS login: reads the
    │                       choice and the text field, the Staging deploy runs from the GitHub API
    │                       (only for "Staging's commit"), the Production Tags from git and
    │                       Production's /version.json; writes the run's summary, and the commit and the
    │                       new Production Tag to the step's outputs, or fails the step with the refusal
    ├── tests/
    │   ├── deploy-decision.test.ts   the deploy decision module, driven through its exported functions
    │   │                   with fake facts: a skip with its summary, a deploy, or a refusal
    │   ├── deploy-prod-guard.test.ts   the guard of pnpm deploy:prod, run as a command against a
    │   │                   real temporary git repo with a local origin: each refusal's message and exit
    │   │                   code, and the guard's place in the package.json scripts
    │   ├── cloudfront-site-gate.test.ts   the viewer request function's path rewrites, run in a
    │   │                   Node vm sandbox
    │   ├── cloudfront-noindex.test.ts   the viewer response function's noindex header, run in a Node
    │   │                   vm sandbox
    │   ├── mail-forwarder.test.ts   the email forwarder, driven through its handler with sample SES
    │   │                   events and a fake bucket and SES: the rewritten From and Reply-To, the
    │   │                   spam and virus verdicts, the subject and the body kept as they are
    │   └── sign-in-allowlist.test.ts   the Staging Allowlist check, driven through its handler with
    │                       sample Cognito events and a fake parameter: who gets in and who doesn't
    │
    ├── bootstrap/          the S3 bucket that holds the other configurations' state
    │   ├── main.tf                 state kept in a local file, which git ignores
    │   └── .terraform.lock.hcl     the exact provider versions this folder uses
    │
    ├── account/            account-wide settings: the monthly cost budget and its email alerts,
    │                       the AWS login of the deploy workflows (the OIDC provider for GitHub and
    │                       the roles github-deploy-staging and github-deploy-production, with one
    │                       shared policy), and the email forwarder; applied from the laptop only
    │   ├── main.tf                 state kept in S3, under account/terraform.tfstate
    │   ├── mail.tf                 the email forwarder for admin@todos.msemko.com, named tdl-mail-*:
    │   │                           SES's identity for todos.msemko.com with its DKIM records, the MX
    │   │                           record, the receipt rule (admin@ only, spam and virus scan), the
    │   │                           bucket of stored messages (deleted after 30 days), and the function
    │   │                           (Node.js 26, arm64, 128 MB, 10 seconds) with its role and its log
    │   │                           group (kept 14 days)
    │   ├── mail-forwarder/         the forwarder function's code, zipped with no build step
    │   │   ├── forwarder.mjs       the logic: stops on a FAIL spam or virus verdict, rewrites From
    │   │   │                       and Reply-To, and keeps the subject and the body as they are
    │   │   └── index.mjs           the Lambda entry point: reads the stored message from S3 and
    │   │                           sends it through SES, with the AWS SDK from Lambda's runtime
    │   ├── terraform.tfvars.example   the variables this folder needs, with placeholders; committed
    │   ├── terraform.tfvars        your own copy, with the alert email address and the forwarding
    │   │                           address; gitignored
    │   └── .terraform.lock.hcl
    │
    ├── modules/
    │   └── app/            the app's AWS resources for one environment, named
    │       │               tdl-<environment>-api: the function's role, its log group (kept 14
    │       │               days), and the function itself, uploaded as a zip of api/dist/ (Node.js 26,
    │       │               arm64, 512 MB, 10 seconds); the HTTP API in front of it, with one route for
    │       │               each entry in api/routes.json, its access log group (kept 14 days, keys in
    │       │               snake_case, the request ID as correlation_id) and a request limit of 10 per
    │       │               second (burst 20); the permission that lets API Gateway call the
    │       │               function; and the site: a private bucket, one CloudFront distribution and
    │       │               its CloudFront Functions; and, when an environment sets a domain, its certificate and its
    │       │               records in an existing Route 53 zone; and the sign-in: a Cognito user
    │       │               pool with Google as its only identity provider, its app client and its
    │       │               domain auth.<domain>, and the JWT authorizer on every route
    │       ├── main.tf             the function, its role and its policies (logs, and the todos table), and the HTTP API
    │       │                       with its JWT authorizer on every route
    │       ├── dynamodb.tf         the todos table, tdl-<environment>-todos: partition key owner_id, sort key
    │       │                       todo_id; deletion protection and point-in-time recovery from the variables
    │       ├── site.tf             the site: the private bucket tdl-<environment>-site-<suffix>, which only
    │       │                       the distribution can read (Origin Access Control, s3:GetObject only);
    │       │                       the distribution (redirect-to-https, PriceClass_100, no custom error
    │       │                       response); the viewer request function, made from
    │       │                       cloudfront-site-gate.js; and the viewer response function, made
    │       │                       from cloudfront-noindex.js, only when noindex_enabled is on
    │       ├── cloudfront-site-gate.js   the viewer request function (cloudfront-js-2.0), which runs in
    │       │                       CloudFront, not in Lambda: sends a page path without a file
    │       │                       extension to /index.html, and passes /api/ paths and file paths on
    │       │                       unchanged
    │       ├── cloudfront-noindex.js   the viewer response function (cloudfront-js-2.0), only on
    │       │                       Staging: adds x-robots-tag: noindex to every response with a
    │       │                       status below 400 (CloudFront skips it on 400 or higher)
    │       ├── cognito.tf          the sign-in: the user pool tdl-<environment>-users (no self sign-up,
    │       │                       deletion protection from the variable), the Google identity provider (the
    │       │                       client ID from the variable, the client secret from Parameter Store, the
    │       │                       scopes openid email profile, email and name mapped), the app client
    │       │                       tdl-<environment>-web (public, code grant, the callback and sign-out URLs,
    │       │                       Cognito's default token lifetimes), the domain auth.<domain> (managed
    │       │                       login, with Cognito's default branding) with its ACM certificate, its
    │       │                       validation record and its alias record, and the Staging Allowlist
    │       │                       trigger when sign_in_allowlist_enabled is on
    │       ├── sign-in-allowlist.tf   the Staging Allowlist, only when sign_in_allowlist_enabled is on:
    │       │                       the function tdl-<environment>-sign-in-allowlist (Node.js 26, arm64,
    │       │                       128 MB, 5 seconds), its role (reads only the parameter
    │       │                       /tdl-<environment>/sign-in-allowlist), its log group (kept 14 days)
    │       │                       and Cognito's permission to start it
    │       ├── sign-in-allowlist/  the Staging Allowlist function's code, zipped with no build step
    │       │   ├── allowlist.mjs   the logic: refuses an email address that isn't on the list
    │       │   └── index.mjs       the Lambda entry point: reads the list from Parameter Store, with
    │       │                       the AWS SDK from Lambda's runtime
    │       ├── domain.tf           the site's own domain, only when domain is set: the ACM certificate,
    │       │                       its DNS validation record and the alias record to the distribution,
    │       │                       in the existing zone, which Terraform only looks up
    │       ├── variables.tf        the module's inputs: environment, noindex_enabled (the
    │       │                       viewer response function, off by default), domain (none
    │       │                       by default), site_distribution_tags, and the todos table's
    │       │                       deletion_protection_enabled and point_in_time_recovery_enabled
    │       │                       (both off by default), google_client_id,
    │       │                       localhost_sign_in_enabled,
    │       │                       user_pool_deletion_protection_enabled and
    │       │                       sign_in_allowlist_enabled (all three off by default)
    │       └── outputs.tf          the module's outputs: api_url, site_url (the domain when set,
    │                               otherwise the CloudFront URL), cognito_domain and
    │                               cognito_client_id (for the React front end's build),
    │                               site_bucket_name and site_distribution_id
    │
    └── envs/               one folder per environment, using the app module once
        ├── prod/           Production, open to everyone, with no noindex header
        │   ├── main.tf             state kept in S3, under envs/prod/terraform.tfstate; the tags
        │   │                       project = to-do-list and environment = prod on every resource;
        │   │                       the domain todos.msemko.com in the
        │   │                       zone msemko.com; the todos table's deletion protection and
        │   │                       point-in-time recovery on; the Production Google client ID; the
        │   │                       user pool's deletion protection on; outputs the site's and the
        │   │                       API's URLs, and what bin/build-frontend.sh and
        │   │                       bin/upload-frontend.sh read
        │   └── .terraform.lock.hcl     the exact versions of the aws and archive providers
        └── staging/        the staging environment, behind the sign-in, with the noindex header
            ├── main.tf             state kept in S3, under envs/staging/terraform.tfstate; the tags
            │                       project = to-do-list and environment = staging on every resource;
            │                       noindex_enabled = true; the domain todos-staging.msemko.com in the
            │                       zone msemko.com; the Staging Google client ID; the sign-in from
            │                       localhost:9000 allowed; outputs the site's and the API's URLs,
            │                       and what bin/build-frontend.sh and bin/upload-frontend.sh read
            └── .terraform.lock.hcl     the exact versions of the aws and archive providers
```
