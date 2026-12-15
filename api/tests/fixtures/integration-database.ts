import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { randomUUID } from "node:crypto";

import { createTodosTable } from "../../dev/reset-local-db.ts";
import type { TodosTable } from "../../src/resources/todos/todos-table.ts";

// Not 8000, where pnpm dev and the e2e run have their DynamoDB Local, so the integration tests can run next to them.
export const DYNAMODB_LOCAL_PORT = 8001;

const client = new DynamoDBClient({
  endpoint: `http://localhost:${DYNAMODB_LOCAL_PORT}`,
  region: "local",
  credentials: { accessKeyId: "local", secretAccessKey: "local" },
});

// An empty todos table that only the calling test uses, in the DynamoDB Local of dynamodb-local-setup.ts.
export const makeTestTodosTable = async (): Promise<TodosTable> => {
  const name = `integration-todos-${randomUUID()}`;
  await createTodosTable(client, name);
  return { name, client, needsAwsSignIn: false };
};
