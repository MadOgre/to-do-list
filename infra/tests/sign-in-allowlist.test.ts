import { describe, expect, it } from "vitest";

import { createAllowlistCheck, type PreTokenGenerationEvent } from "../modules/app/sign-in-allowlist/allowlist.mjs";

// Cognito's pre token generation event, with only the fields that the check reads and returns.
const tokenEvent = (email: string | undefined): PreTokenGenerationEvent => ({
  triggerSource: "TokenGeneration_HostedAuth",
  userName: "Google_103669883438700107732",
  request: { userAttributes: email === undefined ? {} : { email } },
  response: {},
});

// The Staging Allowlist as the parameter holds it: a comma-separated list, as Parameter Store's StringList type stores it.
const checkWithAllowlist = (storedValue: string) => createAllowlistCheck({ readAllowlist: () => Promise.resolve(storedValue) });

describe("the Staging Allowlist check", () => {
  it("lets an address on the allowlist sign in, and returns the event unchanged", async () => {
    const check = checkWithAllowlist("tester@example.com,owner@example.net");
    const event = tokenEvent("owner@example.net");

    await expect(check(event)).resolves.toBe(event);
  });

  it("refuses an address that isn't on the allowlist", async () => {
    const check = checkWithAllowlist("owner@example.net");

    await expect(check(tokenEvent("stranger@example.org"))).rejects.toThrow("not on the Staging Allowlist");
  });

  it("compares the addresses without case and without spaces around the commas", async () => {
    const check = checkWithAllowlist(" Owner@Example.net , tester@example.com ");

    await expect(check(tokenEvent("owner@example.NET"))).resolves.toBeDefined();
    await expect(check(tokenEvent("tester@example.com"))).resolves.toBeDefined();
  });

  it("refuses a User with no email address", async () => {
    const check = checkWithAllowlist("owner@example.net");

    await expect(check(tokenEvent(undefined))).rejects.toThrow("not on the Staging Allowlist");
  });

  it("refuses everyone when the allowlist is empty", async () => {
    const check = checkWithAllowlist(" ");

    await expect(check(tokenEvent(""))).rejects.toThrow("not on the Staging Allowlist");
  });

  it("refuses the sign-in when the allowlist can't be read", async () => {
    const check = createAllowlistCheck({ readAllowlist: () => Promise.reject(new Error("ParameterNotFound")) });

    await expect(check(tokenEvent("owner@example.net"))).rejects.toThrow("ParameterNotFound");
  });
});
