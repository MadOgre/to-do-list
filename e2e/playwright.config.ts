import { defineConfig, devices } from "@playwright/test";

import { FAKE_COGNITO_CLIENT_ID, FAKE_COGNITO_DOMAIN } from "./fake-cognito.ts";

const APP_URL = "http://localhost:9000";

export default defineConfig({
  testDir: "tests",
  // Every test uses the Demo Owner's Todos, so the tests run one at a time.
  workers: 1,
  fullyParallel: false,
  retries: 0,
  // In CI, the github reporter adds an annotation for each failed test, and the html reporter makes the report that the e2e
  // job uploads when a test fails. GitHub Actions sets CI.
  reporter: process.env.CI ? [["list"], ["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: APP_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    // pnpm test:e2e --video sets E2E_VIDEO (see run-tests.ts), because Playwright's command line has no --video option.
    video: process.env.E2E_VIDEO ? "retain-on-failure" : "off",
  },
  // WebKit only: Chromium and Firefox crash on WSL 1, where WebKit runs with default launch options.
  projects: [{ name: "webkit", use: { ...devices["Desktop Safari"] } }],
  webServer: {
    // From the repo root: the port check stops the run while another server answers on pnpm dev's ports, the reset creates
    // the e2e table, then pnpm dev starts the frontend, the API and DynamoDB Local.
    command: "node e2e/check-ports-free.ts && pnpm db:reset && pnpm dev",
    cwd: "..",
    // A shell variable wins over the root .env: DATABASE=e2e gives the run its own table in DynamoDB Local,
    // tdl-e2e-todos, never the developer's or AWS's. The reset and the API both take the table from DATABASE.
    env: {
      DATABASE: "e2e",
      // Every request acts as e2e-user, with no token: the dev server skips the token check (api/dev/dev-auth.ts).
      DEV_AUTH: "e2e",
      // The reset writes the Demo Todos under this Owner, the one that DEV_AUTH=e2e acts as. CI has no root .env.
      SEED_OWNER_ID: "e2e-user",
      // The React front end's sign-in settings: a stored User of the fixture in fixtures.ts signs the tests in.
      VITE_COGNITO_DOMAIN: FAKE_COGNITO_DOMAIN,
      VITE_COGNITO_CLIENT_ID: FAKE_COGNITO_CLIENT_ID,
      // The API logs each request at INFO, which floods the run's output.
      POWERTOOLS_LOG_LEVEL: "WARN",
    },
    // A 200 here proves that Vite, the proxy, the API, DynamoDB Local and the table all work.
    url: `${APP_URL}/api/todos`,
    // A running pnpm dev fails the run before the reset: the tests would write to the developer's Todos. A pnpm dev that is
    // still starting answers 502 and gets past this check, so the port check in the command stops that one.
    reuseExistingServer: false,
    // Shows the pnpm dev output, so a server that fails to start shows its cause.
    stdout: "pipe",
  },
});
