// Reset Local Database: deletes the local todos table that DATABASE chooses, creates it again, and writes the Seed.
// If DynamoDB Local isn't running, the reset starts it first and stops it at the end.
// Usage, in api/: pnpm db:reset
import { CreateTableCommand, DeleteTableCommand, type DynamoDBClient, ResourceNotFoundException } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { type ChildProcess, spawn } from "node:child_process";
import { once } from "node:events";
import { connect } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

import { readDatabase, UNKNOWN_DATABASE_MESSAGE } from "../src/database/database.ts";
import { type TodosTable, todosTable } from "../src/resources/todos/todos-table.ts";
import { seedOwnerId } from "./seeds/seed-owner.ts";
import { writeTodosSeed } from "./seeds/write-todos-seed.ts";

const DYNAMODB_LOCAL_PORT = 8000;
const START_TIMEOUT_MS = 10_000;
const POLL_INTERVAL_MS = 250;

// True when a program accepts connections on DynamoDB Local's port. The reset doesn't check
// that the program is DynamoDB Local: a foreign program makes the reset fail later.
const isPortAnswering = async () => {
  const socket = connect(DYNAMODB_LOCAL_PORT, "localhost");
  try {
    await once(socket, "connect");
    return true;
  } catch {
    return false;
  } finally {
    socket.destroy();
  }
};

// Starts DynamoDB Local with the same values as dev:db in api/package.json, from api/, so that
// DynamoDB Local writes dynamodb-local-metadata.json where git ignores it.
const startDynamoDbLocal = () => {
  const apiFolder = fileURLToPath(new URL("..", import.meta.url));
  const dynamoDbLocal = spawn(
    "java",
    [
      "-Djava.library.path=.dynamodb-local/DynamoDBLocal_lib",
      "-jar",
      ".dynamodb-local/DynamoDBLocal.jar",
      "-sharedDb",
      "-dbPath",
      ".dynamodb-local/data",
      "-port",
      String(DYNAMODB_LOCAL_PORT),
      "-disableTelemetry",
    ],
    { cwd: apiFolder, stdio: "ignore" },
  );
  // Without a listener, a missing java command would crash the reset. The wait below then
  // reports that DynamoDB Local didn't answer, as for a missing DynamoDB Local.
  dynamoDbLocal.on("error", () => {});
  return dynamoDbLocal;
};

const waitUntilAnswering = async () => {
  const deadline = Date.now() + START_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (await isPortAnswering()) {
      return true;
    }
    await sleep(POLL_INTERVAL_MS);
  }
  return false;
};

// Stops the DynamoDB Local that the reset started, and waits until its process has exited,
// so that port 8000 is free for the next pnpm dev.
const stopDynamoDbLocal = async (dynamoDbLocal: ChildProcess) => {
  const hasExited = dynamoDbLocal.exitCode !== null || dynamoDbLocal.signalCode !== null;
  if (!hasExited) {
    const exited = once(dynamoDbLocal, "exit");
    dynamoDbLocal.kill();
    await exited;
  }
};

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

  // The same keys as the real table in infra/modules/app/dynamodb.tf.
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

  const todosWritten = await writeTodosSeed(documentClient, tableName, ownerId);

  console.log(`Reset ${tableName}: ${todosWritten} Todos written.`);
};

const resetLocalTodosTable = ({ client, name }: TodosTable) =>
  resetTodosTable(client, DynamoDBDocumentClient.from(client), name, process.env.SEED_OWNER_ID);

const resetLocalDb = async (table: TodosTable) => {
  if (await isPortAnswering()) {
    await resetLocalTodosTable(table);
  } else {
    console.log("DynamoDB Local isn't running. Starting it…");
    const dynamoDbLocal = startDynamoDbLocal();
    const answered = await waitUntilAnswering();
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
