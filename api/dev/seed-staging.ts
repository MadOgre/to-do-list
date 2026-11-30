// Seed Staging: deletes every Todo in the staging table in AWS, then writes the Seed.
// It asks for yes first, because it changes Staging's real data. It never reaches DynamoDB Local.
// Usage, from the repo root: pnpm seed:staging
import { DescribeTableCommand, DynamoDBClient, ResourceNotFoundException } from "@aws-sdk/client-dynamodb";
import { DeleteCommand, DynamoDBDocumentClient, paginateScan } from "@aws-sdk/lib-dynamodb";
import { createInterface } from "node:readline";

import { dynamoDbClientConfig } from "../src/database/dynamodb-client-config.ts";
import { isCredentialsError } from "./aws-credentials-error.ts";
import { writeTodosSeed } from "./seeds/write-todos-seed.ts";

// Named here, not read from TODOS_TABLE in the root .env: that setting usually names the local table.
const STAGING_TABLE = "tdl-staging-todos";

export const SEED_STAGING_WARNING =
  "This deletes every Todo in the AWS table tdl-staging-todos, then writes the 6 Demo Todos. Type yes to continue:";

const NOT_LOGGED_IN_MESSAGE = "Not logged in to AWS. Run aws login, then run pnpm seed:staging again.";
const NO_TABLE_MESSAGE = "The table tdl-staging-todos doesn't exist. Run pnpm deploy:staging first.";

// Takes the typed line without its line ending, or undefined when the input closed with no line.
// Returns the message that stops Seed Staging, or undefined to continue.
// Only exactly yes continues: no spaces are trimmed, and case counts.
export const seedStagingStopMessage = (typedLine: string | undefined) =>
  typedLine === "yes" ? undefined : "Stopped. Nothing changed.";

// Runs before the warning, so that a missing login or table stops Seed Staging before anything is deleted.
const checkLoginAndTable = async (client: DynamoDBClient) => {
  try {
    await client.config.credentials();
    await client.send(new DescribeTableCommand({ TableName: STAGING_TABLE }));
  } catch (error) {
    if (error instanceof ResourceNotFoundException) {
      throw new Error(NO_TABLE_MESSAGE, { cause: error });
    }
    if (isCredentialsError(error)) {
      throw new Error(NOT_LOGGED_IN_MESSAGE, { cause: error });
    }
    throw error;
  }
};

// Returns undefined when the input closes with no line.
const readOneLine = async () => {
  const lines = createInterface({ input: process.stdin });
  try {
    for await (const line of lines) {
      return line;
    }
    return undefined;
  } finally {
    lines.close();
  }
};

// Reads every page of the scan before the first delete, so that the deletes don't change the pages still to read.
const deleteEveryTodo = async (documentClient: DynamoDBDocumentClient) => {
  const keys: Record<string, unknown>[] = [];
  const pages = paginateScan(
    { client: documentClient },
    { TableName: STAGING_TABLE, ProjectionExpression: "owner_id, todo_id" },
  );
  for await (const page of pages) {
    keys.push(...(page.Items ?? []));
  }
  for (const key of keys) {
    await documentClient.send(new DeleteCommand({ TableName: STAGING_TABLE, Key: key }));
  }
  return keys.length;
};

const seedStaging = async () => {
  const client = new DynamoDBClient(dynamoDbClientConfig("staging"));
  const documentClient = DynamoDBDocumentClient.from(client);

  await checkLoginAndTable(client);

  console.log(SEED_STAGING_WARNING);
  const stopMessage = seedStagingStopMessage(await readOneLine());
  if (stopMessage !== undefined) {
    console.log(stopMessage);
    return;
  }

  const todosDeleted = await deleteEveryTodo(documentClient);
  const todosWritten = await writeTodosSeed(documentClient, STAGING_TABLE);
  console.log(`Deleted ${todosDeleted} Todos. Wrote ${todosWritten} Todos.`);
};

// Only when run as a script: the test imports the confirmation step without an AWS call.
if (import.meta.main) {
  try {
    await seedStaging();
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
