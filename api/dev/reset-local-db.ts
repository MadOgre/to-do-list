// Reset Local Database: deletes the local todos table that DATABASE chooses, creates it again, and writes the Seed.
// If DynamoDB Local isn't running, the reset starts it first and stops it at the end.
// Usage, in api/: pnpm db:reset
import { CreateTableCommand, DeleteTableCommand, type DynamoDBClient, ResourceNotFoundException } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";

import { readDatabase, UNKNOWN_DATABASE_MESSAGE } from "../src/database/database.ts";
import { type TodosTable, todosTable } from "../src/resources/todos/todos-table.ts";
import { isPortAnswering, START_TIMEOUT_MS, startDynamoDbLocal, stopDynamoDbLocal, waitUntilAnswering } from "./dynamodb-local.ts";
import { seedOwnerId } from "./seeds/seed-owner.ts";
import { writeTodosSeed } from "./seeds/write-todos-seed.ts";

// The port of dev:db in api/package.json, where pnpm dev runs DynamoDB Local.
const DYNAMODB_LOCAL_PORT = 8000;

// The table that the reset resets, and its client, always in DynamoDB Local with fake credentials, so
// that the reset never reaches AWS: tdl-e2e-todos for DATABASE=e2e, and the developer's tdl-dev-todos
// for local, staging and prod, so that a developer who works against AWS can still reset the local table.
// SEED_OWNER_ID is checked first, so that its message comes first, as it did before the reset read DATABASE.
// A missing DATABASE stops the reset: the reset never resets a table that the environment names.
export const resetTable = (env: NodeJS.ProcessEnv) => {
  seedOwnerId(env.SEED_OWNER_ID);
  const database = readDatabase(env);
  if (database === "deployed") {
    throw new Error(UNKNOWN_DATABASE_MESSAGE);
  }
  return todosTable(database === "e2e" ? "e2e" : "local", env);
};

// Creates an empty todos table in DynamoDB Local, with the same keys as the real table in
// infra/modules/app/dynamodb.tf. The integration tests create their tables with it too.
export const createTodosTable = async (client: DynamoDBClient, tableName: string) => {
  await client.send(
    new CreateTableCommand({
      TableName: tableName,
      AttributeDefinitions: [
        { AttributeName: "owner_id", AttributeType: "S" },
        { AttributeName: "todo_id", AttributeType: "S" },
      ],
      KeySchema: [
        { AttributeName: "owner_id", KeyType: "HASH" },
        { AttributeName: "todo_id", KeyType: "RANGE" },
      ],
      BillingMode: "PAY_PER_REQUEST",
    }),
  );
};

// The clients are passed in so that a test can run the reset without DynamoDB.
export const resetTodosTable = async (
  client: DynamoDBClient,
  documentClient: DynamoDBDocumentClient,
  tableName: string,
  seedOwnerIdValue: string | undefined,
) => {
  // First, so that a missing SEED_OWNER_ID leaves the table as it is.
  const ownerId = seedOwnerId(seedOwnerIdValue);

  // Deleting a table that doesn't exist yet, before the first reset, isn't an error.
  try {
    await client.send(new DeleteTableCommand({ TableName: tableName }));
  } catch (error) {
    if (!(error instanceof ResourceNotFoundException)) {
      throw error;
    }
  }

  await createTodosTable(client, tableName);

  const todosWritten = await writeTodosSeed(documentClient, tableName, ownerId);

  console.log(`Reset ${tableName}: ${todosWritten} Todos written.`);
};

const resetLocalTodosTable = ({ client, name }: TodosTable) =>
  resetTodosTable(client, DynamoDBDocumentClient.from(client), name, process.env.SEED_OWNER_ID);

const resetLocalDb = async (table: TodosTable) => {
  if (await isPortAnswering(DYNAMODB_LOCAL_PORT)) {
    await resetLocalTodosTable(table);
  } else {
    console.log("DynamoDB Local isn't running. Starting it…");
    const dynamoDbLocal = startDynamoDbLocal(DYNAMODB_LOCAL_PORT, "disk");
    const answered = await waitUntilAnswering(DYNAMODB_LOCAL_PORT);
    // The try/finally stops the DynamoDB Local that the reset started, also after a failure:
    // a left-over java process would hold port 8000 and break the next pnpm dev.
    try {
      if (answered) {
        await resetLocalTodosTable(table);
      }
    } finally {
      await stopDynamoDbLocal(dynamoDbLocal);
    }
    if (answered) {
      console.log("Stopped DynamoDB Local.");
    } else {
      console.error(
        `DynamoDB Local didn't answer within ${START_TIMEOUT_MS / 1000} seconds. Did you run bin/setup-local-deps.sh? See docs/local-development.md.`,
      );
      process.exitCode = 1;
    }
  }
};

// Only when run as a script: the test imports resetTable and resetTodosTable without DynamoDB.
if (import.meta.main) {
  // Before DynamoDB Local starts, so that a missing SEED_OWNER_ID or DATABASE starts nothing.
  const table = resetTable(process.env);
  await resetLocalDb(table);
}
