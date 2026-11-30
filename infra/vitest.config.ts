import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    // The tests run the CloudFront Function's code in a Node vm sandbox, so they run in Node.
    environment: "node",
    // Each test starts with empty mocks: no answer and no calls left over from the test before it.
    clearMocks: true,
  },
});
