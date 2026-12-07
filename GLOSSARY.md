# to-do-list

A to-do list web app built with React and TypeScript.

## Source layout

**Page**:
A component that renders a whole screen and is mounted by a route.
_Avoid_: view, screen, route component

**Shared Component**:
A reusable component used by more than one Page, or large enough to live on its own.
_Avoid_: common, widget, partial

## Data access

**API Function**:
A plain function that performs one request against the JSON API and returns typed data.
_Avoid_: service, endpoint, fetcher

**API Hook**:
A ready-made React Query hook that wraps an API Function for use in components.
_Avoid_: query hook, data hook

## API

**Resource**:
One kind of thing that the API stores and serves, with its own table, routes and folder, such as todos.
_Avoid_: entity, model, collection

**Route**:
One method and path that the API answers, listed in `api/routes.json`, such as `PATCH /api/todos/{todo_id}`.
_Avoid_: endpoint

**Route Handler**:
The function that answers one Route and returns its outcome, its log message and its response.
_Avoid_: controller, lambda

**Repository**:
The one file that reads and writes one Resource's table.
_Avoid_: DAO, store, service

**Outcome**:
The fixed code for how one request ended, such as `not_found`. The log line has it, and so does an error's body.
_Avoid_: status, result code, error code

## To-do list

**Todo**:
Something a User wants to do, added to the list by typing it in. Every Todo is either Active or Completed.
_Avoid_: task, item, entry

**Active**:
A Todo that is not yet done. "Items left" counts the Active Todos.
_Avoid_: open, pending, incomplete

**Completed**:
A Todo a User has marked as done.
_Avoid_: done, finished, checked

**Owner**:
The User a Todo belongs to. A User sees and changes only the Todos that they own. The Todos from before Sign In existed belong to the Demo Owner (`"demo-owner"`), which only Seed Staging still clears.
_Avoid_: account; and user for the Owner of a Todo (see User)

**User**:
A person who has signed in with their Google account. Each Environment has its own Users.

**Version**:
A number on each Todo that grows by one with each change. A change that names an older Version fails, so two tabs can't overwrite each other's changes.
The `version` in `/version.json` isn't a Todo's Version. It is the `git describe` value of the deployed code.
_Avoid_: revision, etag

**Demo Todos**:
The six Todos from the design, which the Seed writes for the developer's own User.
_Avoid_: original, default, sample, starter todos

## Signing in

**Sign In**:
Proving who a User is with their Google account, so that the app shows that User's own Todos.
_Avoid_: log in, login, authenticate

**Sign Out**:
Ending a User's Sign In on one browser. The Sign-in Page shows next.
_Avoid_: log out, logout

**Sign-in Page**:
The Page that a person sees before Sign In, with the "Continue with Google" button.
_Avoid_: login page, login screen

**Privacy Policy Page**:
The public Page at `/privacy` that says what the app stores and why.
_Avoid_: privacy page, terms

## Environments

**Environment**:
One complete copy of the app in AWS, with its own frontend, API and todos table, such as Staging.
_Avoid_: stage, deployment, site

**Staging**:
The Environment for trying the app online before production. Anyone can open its Sign-in Page, but only the Google accounts on the Staging Allowlist can sign in. Search engines stay out.
_Avoid_: dev, test, preview

**Staging Allowlist**:
The email addresses of the Google accounts that may sign in to Staging. They live in Parameter Store, not in git (ADR 0019).

**Production**:
The Environment that people use for real, at `todos.msemko.com`. Anyone with a Google account can sign in.
_Avoid_: live, release

**Database**:
The set of tables that the API reads and writes: the dev or the e2e tables in DynamoDB Local, or the tables of an Environment in AWS. Locally, `DATABASE` names it.
_Avoid_: backend, store, target

## Delivery

**PR Checks**:
The checks that GitHub runs on each PR into `master`. All of them must pass before GitHub allows the merge.
_Avoid_: CI tests, the pipeline, status

**Promote**:
To deploy the commit that Staging runs to Production, with a button on the GitHub website.
_Avoid_: release, ship, publish, push to prod

**Production Tag**:
The git tag that each successful Promote puts on the commit that it deployed, such as `prod-2026-12-01-1`.
_Avoid_: release tag, version tag, version

**Rollback**:
Deploying the commit of an earlier Production Tag to Production again. Staging doesn't change.
_Avoid_: revert, undo, restore

## Operations

**List Todos**:
Reading every Todo of one Owner, newest first.
_Avoid_: get, fetch, load

**Create Todo**:
Adding one new Active Todo.
_Avoid_: add, insert

**Set Todo Completed**:
Marking one Todo as Completed, or as Active again.
_Avoid_: update, toggle, check, complete

**Delete Todo**:
Removing one Todo for good.
_Avoid_: remove, destroy

**Clear Completed Todos**:
Deleting every Completed Todo of one Owner at once.
_Avoid_: purge, delete completed

**Reset Local Database**:
Deleting the local todos table, creating it again, and filling it with the Demo Todos through the Seed. It never touches a table in AWS.
_Avoid_: restore, reseed, clear all

**Seed**:
Filling a newly created local todos table with the Demo Todos, under the Owner that `SEED_OWNER_ID` names. Reset Local Database ends with the Seed.
_Avoid_: populate, fixtures

**Seed Staging**:
Writing the Demo Todos to the staging todos table in AWS under `SEED_OWNER_ID`, after a warning and a yes. It first deletes only the Todos of `SEED_OWNER_ID` and of `"demo-owner"`. It is separate from Reset Local Database.
_Avoid_: seed, reset staging
