import { describe, expect, it } from "vitest";

import { isCredentialsError } from "../../dev/aws-credentials-error.ts";

const awsError = (name: string) => Object.assign(new Error("AWS says no"), { name });

describe("the AWS login check of the dev tools", () => {
  it("counts credentials that can't load as not logged in", () => {
    expect(isCredentialsError(awsError("CredentialsProviderError"))).toBe(true);
    expect(isCredentialsError(awsError("TokenProviderError"))).toBe(true);
  });

  it("counts credentials that AWS rejects as not logged in", () => {
    expect(isCredentialsError(awsError("ExpiredTokenException"))).toBe(true);
    expect(isCredentialsError(awsError("UnrecognizedClientException"))).toBe(true);
    expect(isCredentialsError(awsError("InvalidSignatureException"))).toBe(true);
  });

  it("doesn't count other AWS errors as not logged in", () => {
    expect(isCredentialsError(awsError("ResourceNotFoundException"))).toBe(false);
    expect(isCredentialsError(awsError("AccessDeniedException"))).toBe(false);
  });
});
