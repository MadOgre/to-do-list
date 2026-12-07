import { describe, expect, it } from "vitest";

import { checkInvokeDatabase } from "../../dev/invoke-database.ts";

describe("checkInvokeDatabase", () => {
  it("accepts local", () => {
    expect(() => checkInvokeDatabase({ DATABASE: "local" })).not.toThrow();
  });

  it("refuses e2e", () => {
    expect(() => checkInvokeDatabase({ DATABASE: "e2e" })).toThrow("pnpm invoke runs only with DATABASE=local (see .env.example)");
  });

  it("refuses staging", () => {
    expect(() => checkInvokeDatabase({ DATABASE: "staging" })).toThrow("pnpm invoke runs only with DATABASE=local (see .env.example)");
  });

  it("refuses prod", () => {
    expect(() => checkInvokeDatabase({ DATABASE: "prod" })).toThrow("pnpm invoke runs only with DATABASE=local (see .env.example)");
  });

  it("refuses a missing DATABASE", () => {
    expect(() => checkInvokeDatabase({})).toThrow("pnpm invoke runs only with DATABASE=local (see .env.example)");
  });
});
