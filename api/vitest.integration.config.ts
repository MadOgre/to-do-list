import { defineConfig } from "vitest/config";

// The integration tests: the Repository against a real DynamoDB Local (pnpm test:integration).
// vitest.config.ts runs the unit tests, which need no database.
export default defineConfig({
  test: {
    include: ["tests/**/*.integration.test.ts"],
    environment: "node",
    globalSetup: ["tests/fixtures/dynamodb-local-setup.ts"],
  },
});
