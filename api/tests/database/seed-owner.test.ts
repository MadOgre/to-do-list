import { describe, expect, it } from "vitest";

import { seedOwnerId } from "../../dev/seeds/seed-owner.ts";

const MISSING_MESSAGE = "SEED_OWNER_ID must be set in the root .env (see .env.example)";

describe("The Seed's Owner", () => {
  it("is the value of SEED_OWNER_ID", () => {
    expect(seedOwnerId("7c1e9a52-0000-4000-8000-000000000000")).toBe("7c1e9a52-0000-4000-8000-000000000000");
  });

  it("stops with a message when SEED_OWNER_ID is missing", () => {
    expect(() => seedOwnerId(undefined)).toThrow(MISSING_MESSAGE);
  });

  it("stops with the same message when SEED_OWNER_ID is empty", () => {
    expect(() => seedOwnerId("")).toThrow(MISSING_MESSAGE);
  });
});
