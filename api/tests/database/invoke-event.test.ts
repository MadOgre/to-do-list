import { describe, expect, it } from "vitest";

import { withOwner } from "../../dev/invoke-event.ts";

describe("withOwner", () => {
  it("puts SEED_OWNER_ID into the event's claims as sub, and keeps the event's other fields", () => {
    const event = withOwner({ routeKey: "GET /api/todos", requestContext: { requestId: "local-list-todos" } }, "sub-ana");

    expect(event).toEqual({
      routeKey: "GET /api/todos",
      requestContext: {
        requestId: "local-list-todos",
        authorizer: { jwt: { claims: { sub: "sub-ana" }, scopes: null } },
      },
    });
  });

  it.each([{ label: "missing", value: undefined }, { label: "empty", value: "" }])(
    "stops with the .env message when SEED_OWNER_ID is $label",
    ({ value }) => {
      expect(() => withOwner({ routeKey: "GET /api/todos", requestContext: {} }, value)).toThrow(
        "SEED_OWNER_ID must be set in the root .env (see .env.example)",
      );
    },
  );
});
