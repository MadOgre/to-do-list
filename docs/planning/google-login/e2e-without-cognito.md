# How the e2e tests run without Cognito

This document follows one e2e run, from `pnpm test:e2e` to a passing test, after the google-login feature. It shows where the e2e setting starts, which programs see it, and why no request ever reaches Cognito or Google.

Labels:

- **[Process start]** One program starts another program on your laptop. No network.
- **[Browser navigation]** The browser loads a new page, as when you type an address.
- **[Front-end request]** JavaScript in the page sends an HTTP request, with `axios` or `fetch`.
- **[Test request]** Playwright itself sends an HTTP request, outside the browser.

Facts carry one of three labels:

- **Requirement:** the technology demands it.
- **Decision:** this project chose it (`decisions.md`).
- **Illustration:** a made-up name or value. The spec chooses the real one.

## The programs

| Program | Owner | Where it runs | Its job in the run |
| --- | --- | --- | --- |
| Playwright | Microsoft (a test library) | a Node.js process on your laptop | starts the servers, drives the browser, sends test requests |
| WebKit | Apple (a browser engine, run by Playwright) | a browser process on your laptop | loads the React front end, as Safari would |
| Vite dev server | the Vite project | `localhost:9000` | serves the React front end's files, and passes `/api/*` on to port 3000 (`frontend/vite.config.ts`) |
| Express dev server | this project (`api/dev/server.ts`) | `localhost:3000` | plays API Gateway's part, and calls the same Route Handlers as Lambda |
| DynamoDB Local | AWS (a Java program) | `localhost:8000` | holds the e2e table `tdl-e2e-todos` |

Cognito and Google are not in this table. No step below reaches them.

## Step 1: You start the run

You run `pnpm test:e2e`. Playwright starts, and reads `e2e/playwright.config.ts`.

The config's `webServer` block holds the command that starts the servers, and an `env` block. After this feature, the `env` block holds these values:

```ts
env: {
  TODOS_TABLE: "tdl-e2e-todos",      // today
  DATABASE: "local",                 // today
  POWERTOOLS_LOG_LEVEL: "WARN",      // today
  DEV_AUTH: "e2e",                   // new: the e2e setting (Illustration: the spec names it)
  SEED_OWNER_ID: "e2e-user",         // new (Decision: round 6, Q1)
  VITE_COGNITO_DOMAIN: "https://auth.e2e.invalid",   // new (Illustration)
  VITE_COGNITO_CLIENT_ID: "e2e-client",              // new (Illustration)
},
```

Each line is an **environment variable**: a name and a string value that the operating system keeps for each running process, like a small key-value table that belongs to the process. A process reads its table with `process.env.DEV_AUTH` in Node.js.

**Decision:** the e2e setting exists only in this file. No `.env` file holds it, and no AWS resource knows it.

## Step 2: Playwright starts the servers **[Process start]**

Playwright runs the `webServer` command from the repo root, in a shell:

```
node e2e/check-ports-free.ts && pnpm db:reset && pnpm dev
```

Playwright gives the shell its own environment variables plus the `env` block.

**Requirement:** a process that starts another process passes its environment variables on to it. So every program that this command starts gets `DEV_AUTH=e2e`, `SEED_OWNER_ID=e2e-user` and the rest, unless it changes them.

## Step 3: The reset creates the e2e table **[Process start]**

`pnpm db:reset` runs `node --env-file=../.env dev/reset-local-db.ts` (`api/package.json`).

`--env-file=../.env` tells Node.js to read your root `.env` into the process's environment variables. Your `.env` may hold your real `SEED_OWNER_ID`, such as `7c1e9a52-…`.

**Requirement:** when a variable already exists in the process, Node.js keeps the existing value and ignores the line in the file. So the reset sees `SEED_OWNER_ID=e2e-user`, not your real `sub`. The existing comment in `e2e/playwright.config.ts` says the same thing: "A shell variable wins over the root .env".

The reset then:

1. Deletes the table `tdl-e2e-todos` in DynamoDB Local, and creates it again.
2. Writes the six Demo Todos. Each row gets `owner_id = "e2e-user"`:

   | `owner_id` (partition key) | `todo_id` (sort key) | `title` |
   | --- | --- | --- |
   | `e2e-user` | `3f2a…` | Complete online JavaScript course |
   | `e2e-user` | `9b1c…` | Jog around the park 3x |

   (Two of the six rows. The IDs are Illustrations.)

## Step 4: `pnpm dev` starts three servers **[Process start]**

`pnpm dev` runs `pnpm -r --parallel dev`, which starts each package's `dev` script:

- the React front end's `vite`
- the API's `dev:server`: `nodemon`, which runs `node --env-file=../.env dev/server.ts`
- the API's `dev:db`: DynamoDB Local

All three inherit the `env` block from step 2.

## Step 5: The dev server reads the e2e setting once **[Process start]**

When `api/dev/server.ts` starts, it reads `process.env.DEV_AUTH` and checks it, as it checks `DATABASE` today (`api/dev/dev-database.ts`):

| Value of `DEV_AUTH` | The dev server's mode |
| --- | --- |
| not set (your daily `pnpm dev`) | **normal mode**: read the token, check its expiry |
| `e2e` | **e2e mode**: ignore the token, use `e2e-user` |
| anything else, such as `yes` | stop at start, with an error that names the setting (rule 17) |

**Decision:** the dev server keeps the mode for its whole life. Nothing else in the project reads `DEV_AUTH`.

## Step 6: Vite reads the Cognito settings, and never sees the e2e setting **[Process start]**

Vite also inherits every variable from step 2, `DEV_AUTH` included. Two Vite rules decide what reaches the browser:

1. **Requirement:** Vite exposes to browser code only the variables whose names start with `VITE_`. It writes their values into the JavaScript that it serves, as `import.meta.env.VITE_COGNITO_DOMAIN`.
2. **Requirement:** a variable that already exists in the process wins over the same name in `frontend/.env` or `frontend/.env.local`. So the e2e values from step 1 replace Staging's values from your `frontend/.env.local`.

`DEV_AUTH` doesn't start with `VITE_`, so the React front end never sees it. The React front end has no e2e mode at all. It runs the same code as in production, with fake Cognito settings.

**Why the fake settings:** the sign-in library builds its storage key from them (step 8). The stored User must use the same key. No request ever goes to `auth.e2e.invalid`: the `.invalid` top-level domain never exists on the internet.

## Step 7: Playwright checks that the servers are ready **[Test request]**

Playwright sends this request until it gets `200` (the `url` in the `webServer` block):

```
GET http://localhost:9000/api/todos
```

There is no `Authorization` header. The request travels like this:

1. **Vite** sees a path that starts with `/api`, and passes the request on to `http://localhost:3000/api/todos` (the proxy in `frontend/vite.config.ts`).
2. **The dev server** builds the event that API Gateway would build in AWS (`toEvent` in `api/dev/server.ts`). In e2e mode, it adds the claims, as API Gateway's JWT authorizer adds them in AWS:

   ```json
   {
     "requestContext": {
       "authorizer": {
         "jwt": {
           "claims": { "sub": "e2e-user" }
         }
       }
     }
   }
   ```

   (Only the new part of the event. The real event has many more fields.)

3. **The Route Handler** `listTodos` reads `sub` from the event, and asks the repository for the Todos with `owner_id = "e2e-user"`.
4. **DynamoDB Local** returns the six rows from step 3.
5. The answer is `200` with six Todos. Playwright now knows that Vite, the proxy, the dev server, DynamoDB Local and the table all work.

The Route Handler can't tell whether API Gateway or the dev server filled in `sub`. That is the point of the design: the code that ships to Lambda has no e2e branch.

## Step 8: Playwright stores a signed-in User in the browser

Each test gets a new, empty browser context: a fresh WebKit profile, with empty `localStorage` and no cookies.

Before the page's own scripts run, Playwright writes one entry into `localStorage` for the origin `http://localhost:9000`. It uses Playwright's `storageState` option in the config, or `page.addInitScript()` in a fixture (Decision: round 2, Q5).

The entry is the same row that `oidc-client-ts` writes after a real sign-in:

- **Key:** `oidc.user:<authority>:e2e-client`. The library builds the key from its `authority` setting and the client ID. (Illustration: the builder reads the exact format in the library's code.)
- **Value**, as a JSON string:

  ```json
  {
    "access_token": "e2e-token",
    "refresh_token": "e2e-refresh",
    "id_token": "e2e-id",
    "token_type": "Bearer",
    "scope": "openid email profile",
    "profile": { "sub": "e2e-user", "name": "E2E User", "email": "e2e@example.com" },
    "expires_at": 1796342400
  }
  ```

`"e2e-token"` is a plain string of 9 characters. It is not a JWT: it has no header, no payload and no signature. `expires_at` is a Unix time in seconds, set 24 hours after the run starts (Illustration). That is long enough that the library never tries to renew it during a test.

A test of the Sign-in Page skips this step, so that it starts signed out.

## Step 9: The fixture prepares the e2e User's list **[Test request]**

Before each test, the automatic fixture in `e2e/fixtures.ts` empties the list, and creates the Todos that the test needs:

```
GET    http://localhost:9000/api/todos
DELETE http://localhost:9000/api/todos/3f2a…   (one request for each Todo)
POST   http://localhost:9000/api/todos         {"title": "Buy milk"}
```

These are Playwright's own requests, not the browser's, so they carry no `Authorization` header. The dev server in e2e mode acts as `e2e-user` for each one, as in step 7. The fixture's code doesn't change in this feature.

## Step 10: The test opens the to-do screen **[Browser navigation]**

The test calls `page.goto("/")`. WebKit loads `http://localhost:9000/`, and Vite serves `index.html` and the JavaScript.

The React front end starts:

1. `<AuthProvider>` (`react-oidc-context`) creates the library's `UserManager` with the settings from `import.meta.env`: the fake domain and the fake client ID from step 6.
2. The URL has no `?code=…`, so this isn't the callback. The library calls `getUser()`.
3. `getUser()` reads the `localStorage` entry from step 8, parses the JSON, and compares `expires_at` with the current time. The entry exists and hasn't expired.
4. `<AuthProvider>` reports a signed-in User: `isAuthenticated` is `true`, with the profile and the access token from the entry.

**What doesn't happen:** no request goes to Cognito. Reading a stored User needs no network. The library doesn't check the token's signature either: a browser never checks signatures, because only the API's check protects anything.

The guard lets the to-do screen render. The header's avatar shows `E`, from the name "E2E User".

## Step 11: The to-do screen loads the list **[Front-end request]**

The to-do screen calls `GET /api/todos` through `apiClient`. The interceptor adds the access token from the stored User:

```
GET http://localhost:9000/api/todos
Authorization: Bearer e2e-token
```

Vite passes the request on to the dev server. In e2e mode, the dev server ignores the header, and adds `sub: "e2e-user"` as in step 7. The Route Handler returns the Todos that the fixture created in step 9.

**The same request in the other two places:**

| Where | What checks `Bearer e2e-token` | Result |
| --- | --- | --- |
| The dev server in e2e mode | nothing | `200`, as `e2e-user` |
| The dev server in normal mode (your daily `pnpm dev`) | the dev server splits the token at its dots. `e2e-token` has no dots, so it isn't a JWT | `401` with `{"message":"Unauthorized"}` (rule 16) |
| AWS | API Gateway's JWT authorizer checks the signature with Cognito's public keys | `401`. Lambda never runs |

So the stored fake User works only where the dev server runs in e2e mode.

## Step 12: Tests that click toward Cognito

Some tests click a control that would leave for Cognito: "Continue with Google" (rule 2) and "Sign out" (rule 9). Playwright's `page.route()` catches those requests before they leave the browser:

1. The test registers a handler for addresses on `auth.e2e.invalid` (Illustration) before the click.
2. The click makes the library send its requests: the discovery request for Cognito's settings **[Front-end request]**, the revoke request **[Front-end request]**, or the navigation to `/oauth2/authorize` or `/logout` **[Browser navigation]**.
3. Playwright's handler gets each request instead of the network. The test checks the request's address and parameters, then answers it, or aborts it.

So "Continue with Google" is tested up to the moment that the browser would leave the laptop. The rest of the trip is checked by hand on Staging (decisions.md, "Verified Another Way").

## Where the e2e setting lives, and where it doesn't

| Place | Knows about e2e mode? |
| --- | --- |
| `e2e/playwright.config.ts` | Yes: it sets `DEV_AUTH=e2e`, `SEED_OWNER_ID=e2e-user` and the fake Cognito settings |
| `api/dev/server.ts` | Yes: one branch where it builds the event |
| The Playwright tests and fixtures | Yes: the stored User, and `page.route()` for Cognito's addresses |
| The Lambda code in `api/src/` | No. It reads `sub` from the event, wherever the event comes from |
| The React front end | No. It gets fake Cognito settings, and finds a stored User |
| AWS | No. `pnpm build` bundles only `api/src/index.ts` into the Lambda zip, so `api/dev/server.ts` never deploys |

The last row is why the shortcut is safe: the only code that skips the token check runs only on your laptop, and only when the e2e config starts it.
