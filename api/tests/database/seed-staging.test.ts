import { describe, expect, it } from "vitest";

import { SEED_STAGING_WARNING, seedStagingStopMessage } from "../../dev/seed-staging.ts";

describe("Seed Staging's confirmation step", () => {
  it("warns that it deletes every Todo in tdl-staging-todos and asks for yes", () => {
    expect(SEED_STAGING_WARNING).toBe(
      "This deletes every Todo in the AWS table tdl-staging-todos, then writes the 6 Demo Todos. Type yes to continue:",
    );
  });

  it("stops at y, YES and an empty line", () => {
    expect(seedStagingStopMessage("y")).toBe("Stopped. Nothing changed.");
    expect(seedStagingStopMessage("YES")).toBe("Stopped. Nothing changed.");
    expect(seedStagingStopMessage("")).toBe("Stopped. Nothing changed.");
  });

  it("stops at yes with a space, and at closed input with no line", () => {
    expect(seedStagingStopMessage("yes ")).toBe("Stopped. Nothing changed.");
    expect(seedStagingStopMessage(undefined)).toBe("Stopped. Nothing changed.");
  });

  it("continues at exactly yes", () => {
    expect(seedStagingStopMessage("yes")).toBeUndefined();
  });
});
