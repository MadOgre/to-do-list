// Seed Staging: deletes the Todos of SEED_OWNER_ID and of "demo-owner" in the staging table in AWS, then writes the Seed.
// Other Users' Todos stay.
// It asks for yes first, because it changes Staging's real data. It never reaches DynamoDB Local.
// Usage, from the repo root: pnpm seed:staging
import { DescribeTableCommand, DynamoDBClient, ResourceNotFoundException } from "@aws-sdk/client-dynamodb";
import { DeleteCommand, DynamoDBDocumentClient, paginateScan } from "@aws-sdk/lib-dynamodb";
import { createInterface } from "node:readline";

import { dynamoDbClientConfig } from "../src/database/dynamodb-client-config.ts";
import { isCredentialsError } from "./aws-credentials-error.ts";
import { seedOwnerId } from "./seeds/seed-owner.ts";
import { writeTodosSeed } from "./seeds/write-todos-seed.ts";

// Named here, not read from TODOS_TABLE in the root .env: that setting usually names the local table.
const STAGING_TABLE = "tdl-staging-todos";

// The Demo Owner's ID, from before Sign In existed: Seed Staging still clears its old Todos.
const DEMO_OWNER_ID = "demo-owner";

export const seedStagingWarning = (ownerId: string) =>
  `This deletes the Todos of the owner IDs ${ownerId} and "${DEMO_OWNER_ID}" in the AWS table tdl-staging-todos, then writes the 6 Demo Todos under ${ownerId}. Type yes to continue:`;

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
export const deleteSeedOwnersTodos = async (documentClient: DynamoDBDocumentClient, ownerId: string) => {
  const keys: Record<string, unknown>[] = [];
  const pages = paginateScan(
    { client: documentClient },
    { TableName: STAGING_TABLE, ProjectionExpression: "owner_id, todo_id" },
  );
  for await (const page of pages) {
    for (const item of page.Items ?? []) {
      if (item.owner_id === ownerId || item.owner_id === DEMO_OWNER_ID) {
        keys.push(item);
      }
    }
  }
  for (const key of keys) {
    await documentClient.send(new DeleteCommand({ TableName: STAGING_TABLE, Key: key }));
  }
  return keys.length;
};

// The boundaries of Seed Staging, passed in so that a test can run it without AWS, a terminal or a console.
export type SeedStagingDependencies = {
  seedOwnerIdValue: string | undefined;
  client: DynamoDBClient;
  documentClient: DynamoDBDocumentClient;
  readLine: () => Promise<string | undefined>;
  log: (message: string) => void;
};

export const seedStaging = async ({ seedOwnerIdValue, client, documentClient, readLine, log }: SeedStagingDependencies) => {
  // First, so that a missing SEED_OWNER_ID stops Seed Staging before the login check, the warning and the yes.
  const ownerId = seedOwnerId(seedOwnerIdValue);

  await checkLoginAndTable(client);

  log(seedStagingWarning(ownerId));
  const stopMessage = seedStagingStopMessage(await readLine());
  if (stopMessage !== undefined) {
    log(stopMessage);
    return;
  }

  const todosDeleted = await deleteSeedOwnersTodos(documentClient, ownerId);
  const todosWritten = await writeTodosSeed(documentClient, STAGING_TABLE, ownerId);
  log(`Deleted ${todosDeleted} Todos. Wrote ${todosWritten} Todos.`);
};

// Only when run as a script: the test imports the functions above without an AWS call.
if (import.meta.main) {
  try {
    const client = new DynamoDBClient(dynamoDbClientConfig("staging"));
    await seedStaging({
      seedOwnerIdValue: process.env.SEED_OWNER_ID,
      client,
      documentClient: DynamoDBDocumentClient.from(client),
      readLine: readOneLine,
      log: console.log,
    });
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
