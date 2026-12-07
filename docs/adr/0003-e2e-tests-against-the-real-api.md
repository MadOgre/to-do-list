# The e2e tests run against the real API and DynamoDB Local, in their own table

`pnpm test:e2e` drives the real frontend, the real API and DynamoDB Local, with no mocked API. The tests fake only a server error (500) and a network failure, with Playwright's `page.route`, because the real API can't produce them on demand. The run starts its own `pnpm dev` with `TODOS_TABLE=tdl-e2e-todos`, so the tests never touch the developer's local `tdl-dev-todos` table. The two-tab tests then prove the Version check (409) and the deleted-Todo case (404) from end to end.

## Considered Options

- **A mocked API, with `page.route` for every request** (rejected). The tests would run faster, but they would prove only the frontend against the mock's idea of the API.
- **A separate Owner in the shared table** (rejected). The Owner is the constant `DEMO_OWNER_ID` in `api/src/resources/todos/todos-repository.ts`. A separate Owner changes the API's code, and the glossary's Owner, before logins exist.
- **One shared table, reset before each run** (rejected). The reset deletes the developer's own local Todos.

## Consequences

- The developer stops their own `pnpm dev` before `pnpm test:e2e`, because the ports are fixed. A running `pnpm dev` makes the run fail at once.
- Every test uses the Demo Owner, so the tests run one at a time, with one Playwright worker.
- Each test starts from an empty `tdl-e2e-todos` table, and creates its own Todos through the API.

Update: the todos-table-module feature (`docs/planning/todos-table-module/`) changes how the run chooses its table (ADR 0018). The run now sets `DATABASE=e2e`, not `TODOS_TABLE=tdl-e2e-todos`, and `DATABASE=e2e` gives the table `tdl-e2e-todos` in DynamoDB Local.
