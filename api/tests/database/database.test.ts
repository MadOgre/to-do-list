import { describe, expect, it } from "vitest";

import { readDatabase } from "../../src/database/database.ts";

describe("readDatabase", () => {
  it("refuses the old name dev", () => {
    expect(() => readDatabase({ DATABASE: "dev" })).toThrow("DATABASE must be local, e2e, staging or prod (see .env.example)");
  });

  it("refuses a value in the wrong case", () => {
    expect(() => readDatabase({ DATABASE: "Local" })).toThrow("DATABASE must be local, e2e, staging or prod (see .env.example)");
  });

  it("refuses an empty DATABASE as an unknown value, even with a TODOS_TABLE", () => {
    expect(() => readDatabase({ DATABASE: "", TODOS_TABLE: "tdl-dev-todos" })).toThrow(
      "DATABASE must be local, e2e, staging or prod (see .env.example)",
    );
  });
});
