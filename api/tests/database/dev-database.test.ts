import { describe, expect, it } from "vitest";

import { checkInvokeDatabase, devDatabase, usesAws } from "../../dev/dev-database.ts";

describe("devDatabase", () => {
  it("accepts local", () => {
    expect(devDatabase("local")).toBe("local");
  });

  it("accepts staging", () => {
    expect(devDatabase("staging")).toBe("staging");
  });

  it("accepts prod", () => {
    expect(devDatabase("prod")).toBe("prod");
  });

  it("refuses the old value dev", () => {
    expect(() => devDatabase("dev")).toThrow("DATABASE must be local, staging or prod (see .env.example)");
  });

  it("refuses an unknown value", () => {
    expect(() => devDatabase("production")).toThrow("DATABASE must be local, staging or prod (see .env.example)");
  });

  it("refuses no value", () => {
    expect(() => devDatabase(undefined)).toThrow("DATABASE must be local, staging or prod (see .env.example)");
  });
});

describe("usesAws", () => {
  it("needs an AWS login for prod", () => {
    expect(usesAws("prod")).toBe(true);
  });

  it("needs an AWS login for staging", () => {
    expect(usesAws("staging")).toBe(true);
  });

  it("needs no AWS login for local", () => {
    expect(usesAws("local")).toBe(false);
  });
});

describe("checkInvokeDatabase", () => {
  it("accepts local", () => {
    expect(() => checkInvokeDatabase("local")).not.toThrow();
  });

  it("refuses prod", () => {
    expect(() => checkInvokeDatabase("prod")).toThrow("pnpm invoke runs only with DATABASE=local (see .env.example)");
  });

  it("refuses staging", () => {
    expect(() => checkInvokeDatabase("staging")).toThrow("pnpm invoke runs only with DATABASE=local (see .env.example)");
  });

  it("refuses no value", () => {
    expect(() => checkInvokeDatabase(undefined)).toThrow("pnpm invoke runs only with DATABASE=local (see .env.example)");
  });
});
