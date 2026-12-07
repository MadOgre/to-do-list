import { describe, expect, it } from "vitest";

import { serverDatabase } from "../../dev/server-database.ts";

describe("serverDatabase", () => {
  it("accepts local", () => {
    expect(serverDatabase({ DATABASE: "local" })).toBe("local");
  });

  it("accepts e2e", () => {
    expect(serverDatabase({ DATABASE: "e2e" })).toBe("e2e");
  });

  it("accepts staging", () => {
    expect(serverDatabase({ DATABASE: "staging" })).toBe("staging");
  });

  it("accepts prod", () => {
    expect(serverDatabase({ DATABASE: "prod" })).toBe("prod");
  });

  it("refuses an old .env with no DATABASE and a TODOS_TABLE, as the deployed database", () => {
    expect(() => serverDatabase({ TODOS_TABLE: "tdl-dev-todos" })).toThrow("DATABASE must be local, e2e, staging or prod (see .env.example)");
  });

  it("refuses an unknown value", () => {
    expect(() => serverDatabase({ DATABASE: "production" })).toThrow("DATABASE must be local, e2e, staging or prod (see .env.example)");
  });
});
