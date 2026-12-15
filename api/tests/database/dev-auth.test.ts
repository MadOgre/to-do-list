import { describe, expect, it } from "vitest";

import { devAuth, readToken } from "../../dev/dev-auth.ts";

const UNAUTHORIZED = { statusCode: 401, body: '{"message":"Unauthorized"}' };

const base64Url = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
const bearer = (payload: object) => `Bearer ${base64Url({ alg: "RS256" })}.${base64Url(payload)}.signature`;
const secondsFromNow = (seconds: number) => Math.floor(Date.now() / 1000) + seconds;

describe("readToken", () => {
  it("returns the claims of a valid token", () => {
    const exp = secondsFromNow(30 * 60);

    expect(readToken(bearer({ sub: "7c1e9a52-0000-4000-8000-000000000001", exp }), false)).toEqual({
      claims: { sub: "7c1e9a52-0000-4000-8000-000000000001", exp: String(exp) },
    });
  });

  it("answers 401 when there is no Authorization header", () => {
    expect(readToken(undefined, false)).toEqual({ unauthorized: UNAUTHORIZED });
  });

  it("answers 401 for an expired token", () => {
    expect(readToken(bearer({ sub: "7c1e9a52", exp: secondsFromNow(-60) }), false)).toEqual({ unauthorized: UNAUTHORIZED });
  });

  it("answers 401 when the token is not a token", () => {
    expect(readToken("Bearer abc", false)).toEqual({ unauthorized: UNAUTHORIZED });
  });

  it("answers 401 for a token with no sub", () => {
    expect(readToken(bearer({ exp: secondsFromNow(60) }), false)).toEqual({ unauthorized: UNAUTHORIZED });
  });

  it("answers 401 for a token with no exp", () => {
    expect(readToken(bearer({ sub: "7c1e9a52" }), false)).toEqual({ unauthorized: UNAUTHORIZED });
  });

  it("acts as e2e-user with the e2e setting and a token", () => {
    expect(readToken("Bearer e2e-token", true)).toEqual({ claims: { sub: "e2e-user" } });
  });

  it("acts as e2e-user with the e2e setting and no token", () => {
    expect(readToken(undefined, true)).toEqual({ claims: { sub: "e2e-user" } });
  });
});

describe("devAuth", () => {
  const E2E_ON_AWS_MESSAGE = "DEV_AUTH=e2e works only with DATABASE=local or e2e, so that no request without a sign-in reaches the data in AWS";

  it("accepts e2e with a table in DynamoDB Local", () => {
    expect(devAuth("e2e", false)).toBe(true);
  });

  it("refuses e2e with a table in AWS", () => {
    expect(() => devAuth("e2e", true)).toThrow(E2E_ON_AWS_MESSAGE);
  });

  it("accepts no value with a table in DynamoDB Local", () => {
    expect(devAuth(undefined, false)).toBe(false);
  });

  it("accepts no value with a table in AWS", () => {
    expect(devAuth(undefined, true)).toBe(false);
  });

  it("refuses an unknown value", () => {
    expect(() => devAuth("yes", false)).toThrow("DEV_AUTH must be e2e, or unset (see docs/local-development.md)");
  });
});
