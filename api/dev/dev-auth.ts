// The dev server plays API Gateway's JWT authorizer. It reads the token's payload and checks `sub` and `exp`.
// It checks no signature: a check on localhost protects nothing, and the deployed API checks the real one.

// API Gateway's HTTP API gives every claim to the Lambda as a string, so the dev server does the same.
export type TokenClaims = Record<string, string>;

interface UnauthorizedResponse {
  statusCode: 401;
  body: string;
}

export type TokenResult = { claims: TokenClaims } | { unauthorized: UnauthorizedResponse };

const UNAUTHORIZED: TokenResult = { unauthorized: { statusCode: 401, body: '{"message":"Unauthorized"}' } };

const E2E_CLAIMS: TokenClaims = { sub: "e2e-user" };

// The dev server's check of DEV_AUTH. Unset is the normal case; e2e is the only other value.
// e2e skips the sign-in, so it is refused with a table in AWS: there it would change real data as e2e-user.
// Returns true when every request must act as the e2e user.
export const devAuth = (value: string | undefined, needsAwsSignIn: boolean): boolean => {
  if (value !== undefined && value !== "e2e") {
    throw new Error("DEV_AUTH must be e2e, or unset (see docs/local-development.md)");
  }
  const isE2e = value === "e2e";
  if (isE2e && needsAwsSignIn) {
    throw new Error("DEV_AUTH=e2e works only with DATABASE=local or e2e, so that no request without a sign-in reaches the data in AWS");
  }
  return isE2e;
};

const readPayload = (authorization: string): Record<string, unknown> | undefined => {
  const match = /^Bearer (\S+)$/.exec(authorization);
  const parts = match?.[1]?.split(".");
  if (parts?.length !== 3) {
    return undefined;
  }
  try {
    const payload: unknown = JSON.parse(Buffer.from(parts[1] ?? "", "base64url").toString("utf8"));
    return typeof payload === "object" && payload !== null && !Array.isArray(payload) ? (payload as Record<string, unknown>) : undefined;
  } catch {
    return undefined;
  }
};

// Returns the token's claims, or the 401 that API Gateway would send. With the e2e setting, every request acts as e2e-user.
export const readToken = (authorization: string | undefined, e2e: boolean): TokenResult => {
  if (e2e) {
    return { claims: E2E_CLAIMS };
  }
  const claims = authorization === undefined ? undefined : readPayload(authorization);
  const { sub, exp } = claims ?? {};
  const isValid = typeof sub === "string" && sub !== "" && typeof exp === "number" && exp * 1000 > Date.now();
  if (claims === undefined || !isValid) {
    return UNAUTHORIZED;
  }
  const entries = Object.entries(claims).map(([name, value]): [string, string] => [name, typeof value === "string" ? value : JSON.stringify(value)]);
  return { claims: Object.fromEntries(entries) };
};
