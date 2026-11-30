import { describe, expect, it } from "vitest";

import { devDatabase } from "../../dev/dev-database.ts";

describe("devDatabase", () => {
  it("accepts local", () => {
    expect(devDatabase("local")).toBe("local");
  });

  it("accepts staging", () => {
    expect(devDatabase("staging")).toBe("staging");
  });

  it("refuses the old value dev", () => {
    expect(() => devDatabase("dev")).toThrow("DATABASE must be local or staging (see .env.example)");
  });

  it("refuses an unknown value", () => {
    expect(() => devDatabase("production")).toThrow("DATABASE must be local or staging (see .env.example)");
  });

  it("refuses no value", () => {
    expect(() => devDatabase(undefined)).toThrow("DATABASE must be local or staging (see .env.example)");
  });
});
