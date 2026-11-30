import { describe, expect, it } from "vitest";

import { decidePromote, decideStagingDeploy, decideStagingsCommitPromote } from "../deploy-decision/deploy-decision.ts";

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

describe("Promote with \"Staging's commit\"", () => {
  it("deploys the commit of the last passed Staging deploy", () => {
    const decision = decideStagingsCommitPromote({
      stagingDeploys: [{ commit: "c3c3c3c", result: "passed" }],
      productionTags: [],
      productionVersion: "b2b2b2b",
      now: new Date("2026-12-03T15:00:00Z"),
    });

    expect(decision).toEqual({
      outcome: "deploy",
      commit: "c3c3c3c",
      existingTag: null,
      newTag: "prod-2026-12-03-1",
      notes: [],
    });
  });

  it("deploys the last passed Staging deploy while a newer one still runs, and says so in the summary", () => {
    const decision = decideStagingsCommitPromote({
      stagingDeploys: [
        { commit: "d4d4d4d", result: "running" },
        { commit: "c3c3c3c", result: "passed" },
      ],
      productionTags: [],
      productionVersion: "b2b2b2b",
      now: new Date("2026-12-03T15:00:00Z"),
    });

    expect(decision).toEqual({
      outcome: "deploy",
      commit: "c3c3c3c",
      existingTag: null,
      newTag: "prod-2026-12-03-1",
      notes: ["A newer Staging deploy, for d4d4d4d, was still running."],
    });
  });

  it("refuses when the newest finished Staging deploy failed", () => {
    const decision = decideStagingsCommitPromote({
      stagingDeploys: [
        { commit: "d4d4d4d", result: "failed" },
        { commit: "c3c3c3c", result: "passed" },
      ],
      productionTags: [],
      productionVersion: "b2b2b2b",
      now: new Date("2026-12-03T15:00:00Z"),
    });

    expect(decision).toEqual({
      outcome: "refuse",
      message: "The newest Staging deploy, for d4d4d4d, failed. Fix Staging first, or choose The tag below.",
    });
  });

  it("refuses when no Staging deploy has passed yet", () => {
    const decision = decideStagingsCommitPromote({
      stagingDeploys: [],
      productionTags: [],
      productionVersion: "b2b2b2b",
      now: new Date("2026-12-03T15:00:00Z"),
    });

    expect(decision).toEqual({ outcome: "refuse", message: "No Staging deploy has passed yet." });
  });

  it("refuses when Production already runs the commit of the last passed Staging deploy", () => {
    const decision = decideStagingsCommitPromote({
      stagingDeploys: [{ commit: "c3c3c3c", result: "passed" }],
      productionTags: [{ name: "prod-2026-12-01-1", commit: "c3c3c3c" }],
      productionVersion: "prod-2026-12-01-1",
      now: new Date("2026-12-03T15:00:00Z"),
    });

    expect(decision).toEqual({ outcome: "refuse", message: "Production already runs c3c3c3c (prod-2026-12-01-1)." });
  });

  it("refuses when Production already runs the commit untagged, after Promotes past its tag", () => {
    const decision = decideStagingsCommitPromote({
      stagingDeploys: [{ commit: "c3c3c3c0000000000000000000000000000000c3", result: "passed" }],
      productionTags: [{ name: "prod-2026-12-01-1", commit: "b2b2b2b0000000000000000000000000000000b2" }],
      productionVersion: "prod-2026-12-01-1-4-gc3c3c3c",
      now: new Date("2026-12-03T15:00:00Z"),
    });

    expect(decision).toEqual({
      outcome: "refuse",
      message: "Production already runs c3c3c3c (prod-2026-12-01-1-4-gc3c3c3c).",
    });
  });

  it("refuses when Production already runs the commit, shown as a bare commit before any Production Tag", () => {
    const decision = decideStagingsCommitPromote({
      stagingDeploys: [{ commit: "c3c3c3c0000000000000000000000000000000c3", result: "passed" }],
      productionTags: [],
      productionVersion: "c3c3c3c",
      now: new Date("2026-12-03T15:00:00Z"),
    });

    expect(decision).toEqual({ outcome: "refuse", message: "Production already runs c3c3c3c (c3c3c3c)." });
  });

  it("deploys a Staging commit that already has a Production Tag with that tag, after a Rollback", () => {
    const decision = decideStagingsCommitPromote({
      stagingDeploys: [{ commit: "d4d4d4d", result: "passed" }],
      productionTags: [
        { name: "prod-2026-12-03-1", commit: "c3c3c3c" },
        { name: "prod-2026-12-03-2", commit: "d4d4d4d" },
      ],
      productionVersion: "prod-2026-12-03-1",
      now: new Date("2026-12-03T15:00:00Z"),
    });

    expect(decision).toEqual({
      outcome: "deploy",
      commit: "d4d4d4d",
      existingTag: "prod-2026-12-03-2",
      newTag: null,
      notes: [],
    });
  });

  it("looks past a cancelled and a skipped Staging deploy to the deploys before them", () => {
    const decision = decideStagingsCommitPromote({
      stagingDeploys: [
        { commit: "e5e5e5e", result: "cancelled" },
        { commit: "d4d4d4d", result: "skipped" },
        { commit: "c3c3c3c", result: "passed" },
      ],
      productionTags: [],
      productionVersion: "b2b2b2b",
      now: new Date("2026-12-03T15:00:00Z"),
    });

    expect(decision).toEqual({
      outcome: "deploy",
      commit: "c3c3c3c",
      existingTag: null,
      newTag: "prod-2026-12-03-1",
      notes: [],
    });
  });

  it("deploys when Production's version.json can't be read, and says that the check was skipped", () => {
    const decision = decideStagingsCommitPromote({
      stagingDeploys: [{ commit: "c3c3c3c", result: "passed" }],
      productionTags: [{ name: "prod-2026-12-01-1", commit: "c3c3c3c" }],
      productionVersion: null,
      now: new Date("2026-12-03T15:00:00Z"),
    });

    expect(decision).toEqual({
      outcome: "deploy",
      commit: "c3c3c3c",
      existingTag: "prod-2026-12-01-1",
      newTag: null,
      notes: [
        "Can't read https://todos.msemko.com/version.json, so the check whether Production already runs c3c3c3c was skipped.",
      ],
    });
  });
});

describe("the Production Tag of a Promote", () => {
  it("puts the first Production Tag of the day on a commit with no Production Tag", () => {
    const decision = decideStagingsCommitPromote({
      stagingDeploys: [{ commit: "c3c3c3c", result: "passed" }],
      productionTags: [{ name: "prod-2026-12-01-1", commit: "b2b2b2b" }],
      productionVersion: "prod-2026-12-01-1",
      now: new Date("2026-12-03T15:00:00Z"),
    });

    expect(decision).toEqual({
      outcome: "deploy",
      commit: "c3c3c3c",
      existingTag: null,
      newTag: "prod-2026-12-03-1",
      notes: [],
    });
  });

  it("numbers the second Promote of a day 2", () => {
    const decision = decideStagingsCommitPromote({
      stagingDeploys: [{ commit: "d4d4d4d", result: "passed" }],
      productionTags: [{ name: "prod-2026-12-03-1", commit: "c3c3c3c" }],
      productionVersion: "prod-2026-12-03-1",
      now: new Date("2026-12-03T18:00:00Z"),
    });

    expect(decision).toEqual({
      outcome: "deploy",
      commit: "d4d4d4d",
      existingTag: null,
      newTag: "prod-2026-12-03-2",
      notes: [],
    });
  });

  it("dates the Production Tag by the UTC date, when the local date is still the day before", () => {
    const decision = decideStagingsCommitPromote({
      stagingDeploys: [{ commit: "d4d4d4d", result: "passed" }],
      productionTags: [{ name: "prod-2026-12-03-1", commit: "c3c3c3c" }],
      productionVersion: "prod-2026-12-03-1",
      // 23:30 on 3 December in a time zone 5 hours behind UTC, which is 04:30 on 4 December in UTC.
      now: new Date("2026-12-03T23:30:00-05:00"),
    });

    expect(decision).toEqual({
      outcome: "deploy",
      commit: "d4d4d4d",
      existingTag: null,
      newTag: "prod-2026-12-04-1",
      notes: [],
    });
  });

  it("numbers the Production Tag past a stray prod- tag that isn't a Production Tag", () => {
    const decision = decidePromote({
      choice: "Staging's commit",
      tagText: "",
      stagingDeploys: [{ commit: "d4d4d4d", result: "passed" }],
      productionTags: [
        { name: "prod-2026-12-03-1", commit: "c3c3c3c" },
        { name: "prod-2026-12-03-x", commit: "e5e5e5e" },
      ],
      productionVersion: "prod-2026-12-03-1",
      now: new Date("2026-12-03T18:00:00Z"),
    });

    expect(decision).toEqual({
      outcome: "deploy",
      commit: "d4d4d4d",
      existingTag: null,
      newTag: "prod-2026-12-03-2",
      notes: [],
    });
  });
});

describe('A Rollback with "The tag below"', () => {
  it("deploys the commit of the Production Tag in the text field, and creates no new tag", () => {
    const decision = decidePromote({
      choice: "The tag below",
      tagText: "prod-2026-12-01-1",
      stagingDeploys: [{ commit: "d4d4d4d", result: "passed" }],
      productionTags: [
        { name: "prod-2026-12-01-1", commit: "b2b2b2b" },
        { name: "prod-2026-12-03-1", commit: "d4d4d4d" },
      ],
      productionVersion: "prod-2026-12-03-1",
      now: new Date("2026-12-04T15:00:00Z"),
    });

    expect(decision).toEqual({
      outcome: "deploy",
      commit: "b2b2b2b",
      existingTag: "prod-2026-12-01-1",
      newTag: null,
      notes: [],
    });
  });

  it("refuses text that isn't a Production Tag", () => {
    const decision = decidePromote({
      choice: "The tag below",
      tagText: "v1.0",
      stagingDeploys: [{ commit: "d4d4d4d", result: "passed" }],
      productionTags: [{ name: "prod-2026-12-01-1", commit: "b2b2b2b" }],
      productionVersion: "prod-2026-12-01-1",
      now: new Date("2026-12-04T15:00:00Z"),
    });

    expect(decision).toEqual({ outcome: "refuse", message: "v1.0 isn't a Production Tag." });
  });

  it("refuses a stray prod- tag that isn't a Production Tag", () => {
    const decision = decidePromote({
      choice: "The tag below",
      tagText: "prod-test",
      stagingDeploys: [{ commit: "d4d4d4d", result: "passed" }],
      productionTags: [
        { name: "prod-2026-12-01-1", commit: "b2b2b2b" },
        { name: "prod-test", commit: "e5e5e5e" },
      ],
      productionVersion: "prod-2026-12-01-1",
      now: new Date("2026-12-04T15:00:00Z"),
    });

    expect(decision).toEqual({ outcome: "refuse", message: "prod-test isn't a Production Tag." });
  });

  it("refuses an empty text field", () => {
    const decision = decidePromote({
      choice: "The tag below",
      tagText: "",
      stagingDeploys: [{ commit: "d4d4d4d", result: "passed" }],
      productionTags: [{ name: "prod-2026-12-01-1", commit: "b2b2b2b" }],
      productionVersion: "prod-2026-12-01-1",
      now: new Date("2026-12-04T15:00:00Z"),
    });

    expect(decision).toEqual({ outcome: "refuse", message: "Type a Production Tag in the text field." });
  });

  it("refuses text in the text field with \"Staging's commit\"", () => {
    const decision = decidePromote({
      choice: "Staging's commit",
      tagText: "prod-2026-12-01-1",
      stagingDeploys: [{ commit: "d4d4d4d", result: "passed" }],
      productionTags: [{ name: "prod-2026-12-01-1", commit: "b2b2b2b" }],
      productionVersion: "prod-2026-12-01-1",
      now: new Date("2026-12-04T15:00:00Z"),
    });

    expect(decision).toEqual({
      outcome: "refuse",
      message: "The text field is only for The tag below. Empty the field, or choose The tag below.",
    });
  });

  it("deploys the Production Tag that Production already runs, with no refusal", () => {
    const decision = decidePromote({
      choice: "The tag below",
      tagText: "prod-2026-12-01-1",
      stagingDeploys: [{ commit: "b2b2b2b", result: "passed" }],
      productionTags: [{ name: "prod-2026-12-01-1", commit: "b2b2b2b" }],
      productionVersion: "prod-2026-12-01-1",
      now: new Date("2026-12-04T15:00:00Z"),
    });

    expect(decision).toEqual({
      outcome: "deploy",
      commit: "b2b2b2b",
      existingTag: "prod-2026-12-01-1",
      newTag: null,
      notes: [],
    });
  });
});

describe('A Rollback with "One release back"', () => {
  const productionTags = [
    { name: "prod-2026-12-01-1", commit: "b2b2b2b" },
    { name: "prod-2026-12-02-1", commit: "c3c3c3c" },
    { name: "prod-2026-12-03-1", commit: "d4d4d4d" },
  ];

  it("deploys the Production Tag just before the one that Production runs, and creates no new tag", () => {
    const decision = decidePromote({
      choice: "One release back",
      tagText: "",
      stagingDeploys: [],
      productionTags,
      productionVersion: "prod-2026-12-03-1",
      now: new Date("2026-12-04T15:00:00Z"),
    });

    expect(decision).toEqual({
      outcome: "deploy",
      commit: "c3c3c3c",
      existingTag: "prod-2026-12-02-1",
      newTag: null,
      notes: [],
    });
  });

  it("walks back a second release when Production already runs the release before", () => {
    const decision = decidePromote({
      choice: "One release back",
      tagText: "",
      stagingDeploys: [],
      productionTags,
      productionVersion: "prod-2026-12-02-1",
      now: new Date("2026-12-04T15:00:00Z"),
    });

    expect(decision).toEqual({
      outcome: "deploy",
      commit: "b2b2b2b",
      existingTag: "prod-2026-12-01-1",
      newTag: null,
      notes: [],
    });
  });

  it("refuses when Production runs the oldest Production Tag", () => {
    const decision = decidePromote({
      choice: "One release back",
      tagText: "",
      stagingDeploys: [],
      productionTags,
      productionVersion: "prod-2026-12-01-1",
      now: new Date("2026-12-04T15:00:00Z"),
    });

    expect(decision).toEqual({ outcome: "refuse", message: "prod-2026-12-01-1 is the oldest Production Tag." });
  });

  it("skips a stray prod- tag that isn't a Production Tag, so the oldest Production Tag has none before it", () => {
    const decision = decidePromote({
      choice: "One release back",
      tagText: "",
      stagingDeploys: [],
      productionTags: [{ name: "prod-test", commit: "e5e5e5e" }, ...productionTags],
      productionVersion: "prod-2026-12-01-1",
      now: new Date("2026-12-04T15:00:00Z"),
    });

    expect(decision).toEqual({ outcome: "refuse", message: "prod-2026-12-01-1 is the oldest Production Tag." });
  });

  it("refuses when Production runs an untagged commit after a laptop deploy", () => {
    const decision = decidePromote({
      choice: "One release back",
      tagText: "",
      stagingDeploys: [],
      productionTags,
      productionVersion: "prod-2026-12-03-1-2-ge5e5e5e",
      now: new Date("2026-12-04T15:00:00Z"),
    });

    expect(decision).toEqual({
      outcome: "refuse",
      message: "Production runs prod-2026-12-03-1-2-ge5e5e5e, which has no Production Tag. Choose The tag below.",
    });
  });

  it("refuses when Production's version.json can't be read", () => {
    const decision = decidePromote({
      choice: "One release back",
      tagText: "",
      stagingDeploys: [],
      productionTags,
      productionVersion: null,
      now: new Date("2026-12-04T15:00:00Z"),
    });

    expect(decision).toEqual({ outcome: "refuse", message: "Can't read https://todos.msemko.com/version.json." });
  });

  it('leaves "The tag below" working when Production\'s version.json can\'t be read', () => {
    const decision = decidePromote({
      choice: "The tag below",
      tagText: "prod-2026-12-01-1",
      stagingDeploys: [],
      productionTags,
      productionVersion: null,
      now: new Date("2026-12-04T15:00:00Z"),
    });

    expect(decision).toEqual({
      outcome: "deploy",
      commit: "b2b2b2b",
      existingTag: "prod-2026-12-01-1",
      newTag: null,
      notes: [],
    });
  });

  it("sorts the Production Tags of a day by their number as a number, so prod-2026-12-03-10 comes after -9", () => {
    const decision = decidePromote({
      choice: "One release back",
      tagText: "",
      stagingDeploys: [],
      // The order of git for-each-ref, which sorts the names as text.
      productionTags: [
        { name: "prod-2026-12-03-1", commit: "c3c3c3c" },
        { name: "prod-2026-12-03-10", commit: "f6f6f6f" },
        { name: "prod-2026-12-03-9", commit: "e5e5e5e" },
      ],
      productionVersion: "prod-2026-12-03-10",
      now: new Date("2026-12-04T15:00:00Z"),
    });

    expect(decision).toEqual({
      outcome: "deploy",
      commit: "e5e5e5e",
      existingTag: "prod-2026-12-03-9",
      newTag: null,
      notes: [],
    });
  });

  it("refuses when Production runs a bare commit, deployed before any Production Tag", () => {
    const decision = decidePromote({
      choice: "One release back",
      tagText: "",
      stagingDeploys: [],
      productionTags,
      productionVersion: "a1a1a1a",
      now: new Date("2026-12-04T15:00:00Z"),
    });

    expect(decision).toEqual({
      outcome: "refuse",
      message: "Production runs a1a1a1a, which has no Production Tag. Choose The tag below.",
    });
  });
});
