import { describe, expect, it } from "vitest";

import { todosTableName } from "../../src/database/todos-table-name.ts";

describe("todosTableName", () => {
  it("always uses tdl-staging-todos for staging, whatever TODOS_TABLE says", () => {
    expect(todosTableName("staging", "tdl-prod-todos")).toBe("tdl-staging-todos");
  });

  it("always uses tdl-prod-todos for prod, whatever TODOS_TABLE says", () => {
    expect(todosTableName("prod", "tdl-staging-todos")).toBe("tdl-prod-todos");
  });

  it("needs no TODOS_TABLE for prod", () => {
    expect(todosTableName("prod", undefined)).toBe("tdl-prod-todos");
  });

  it("needs no TODOS_TABLE for staging", () => {
    expect(todosTableName("staging", undefined)).toBe("tdl-staging-todos");
  });

  it("uses TODOS_TABLE for local", () => {
    expect(todosTableName("local", "tdl-e2e-todos")).toBe("tdl-e2e-todos");
  });

  it("uses TODOS_TABLE when no database is set, as in the deployed Lambda", () => {
    expect(todosTableName(undefined, "tdl-staging-todos")).toBe("tdl-staging-todos");
  });

  it("refuses a missing TODOS_TABLE for local", () => {
    expect(() => todosTableName("local", undefined)).toThrow("TODOS_TABLE environment variable must be set");
  });

  it("refuses a missing TODOS_TABLE when no database is set, as in the deployed Lambda", () => {
    expect(() => todosTableName(undefined, undefined)).toThrow("TODOS_TABLE environment variable must be set");
  });
});
