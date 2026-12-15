// Vitest's global setup for the integration tests (vitest.integration.config.ts): starts a DynamoDB Local
// in memory before the tests, and stops it after them. Nothing that a test writes reaches a file.
import type { ChildProcess } from "node:child_process";

import { isPortAnswering, START_TIMEOUT_MS, startDynamoDbLocal, stopDynamoDbLocal, waitUntilAnswering } from "../../dev/dynamodb-local.ts";
import { DYNAMODB_LOCAL_PORT } from "./integration-database.ts";

let dynamoDbLocal: ChildProcess | undefined;

export const teardown = async () => {
  if (dynamoDbLocal !== undefined) {
    await stopDynamoDbLocal(dynamoDbLocal);
  }
};

export const setup = async () => {
  if (await isPortAnswering(DYNAMODB_LOCAL_PORT)) {
    throw new Error(`Port ${DYNAMODB_LOCAL_PORT} is in use, and the integration tests start their own DynamoDB Local there. Stop the program on that port, then run the tests again.`);
  }
  dynamoDbLocal = startDynamoDbLocal(DYNAMODB_LOCAL_PORT, "memory");
  if (!(await waitUntilAnswering(DYNAMODB_LOCAL_PORT))) {
    await teardown();
    throw new Error(`DynamoDB Local didn't answer within ${START_TIMEOUT_MS / 1000} seconds. Did you run bin/setup-local-deps.sh? See docs/local-development.md.`);
  }
};
