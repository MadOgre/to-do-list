import { describe, expect, it } from "vitest";

import { decideStagingDeploy } from "../deploy-decision/deploy-decision.ts";

describe("the Staging deploy's decision", () => {
  it("skips a re-run of an old Staging deploy and names the newer master commit", () => {
    const decision = decideStagingDeploy({ commit: "c3c3c3c", newestMasterCommit: "d4d4d4d" });

    expect(decision).toEqual({
      outcome: "skip",
      summary: "Skipped: master is now d4d4d4d, and its own deploy covers c3c3c3c.",
    });
  });

  it("names each full commit in the skip summary by its first seven characters", () => {
    const decision = decideStagingDeploy({
      commit: "c3c3c3c0000000000000000000000000000000c3",
      newestMasterCommit: "d4d4d4d0000000000000000000000000000000d4",
    });

    expect(decision).toEqual({
      outcome: "skip",
      summary: "Skipped: master is now d4d4d4d, and its own deploy covers c3c3c3c.",
    });
  });

  it("deploys a re-run of the newest master commit", () => {
    const decision = decideStagingDeploy({ commit: "c3c3c3c", newestMasterCommit: "c3c3c3c" });

    expect(decision).toEqual({ outcome: "deploy", commit: "c3c3c3c" });
  });
});
