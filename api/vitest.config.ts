import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    // These need DynamoDB Local: pnpm test:integration runs them (vitest.integration.config.ts).
    exclude: [...configDefaults.exclude, "tests/**/*.integration.test.ts"],
    // The API runs in Node, in Lambda and in the dev server, so the tests run in Node too.
    environment: "node",
    // Each test starts with empty mocks: no answer and no calls left over from the test before it.
    clearMocks: true,
  },
});
