import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { isPortAnswering, withDynamoDbLocal } from "../../dev/dynamodb-local.ts";
import { DYNAMODB_LOCAL_PORT as RUNNING_PORT } from "../fixtures/integration-database.ts";

// Nothing runs here, unlike on the port of the global setup's DynamoDB Local.
const FREE_PORT = 8002;

describe("withDynamoDbLocal", () => {
  beforeEach(() => {
    vi.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("starts DynamoDB Local for the step, and stops it after the step", async () => {
    let answeredDuringStep = false;

    await withDynamoDbLocal(FREE_PORT, "memory", async () => {
      answeredDuringStep = await isPortAnswering(FREE_PORT);
    });

    expect(answeredDuringStep).toBe(true);
    expect(await isPortAnswering(FREE_PORT)).toBe(false);
  });

  it("stops DynamoDB Local after a step that fails, and passes the error on", async () => {
    const failingStep = () => Promise.reject(new Error("the step failed"));

    await expect(withDynamoDbLocal(FREE_PORT, "memory", failingStep)).rejects.toThrow("the step failed");

    expect(await isPortAnswering(FREE_PORT)).toBe(false);
  });

  it("uses a DynamoDB Local that already runs, and leaves it running", async () => {
    const step = vi.fn(() => Promise.resolve());

    await withDynamoDbLocal(RUNNING_PORT, "memory", step);

    expect(step).toHaveBeenCalledOnce();
    expect(await isPortAnswering(RUNNING_PORT)).toBe(true);
  });
});
