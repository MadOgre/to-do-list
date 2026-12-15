// Starts and stops DynamoDB Local for the tools that need it without pnpm dev: Reset Local Database,
// pnpm invoke and the integration tests.
import { type ChildProcess, spawn } from "node:child_process";
import { once } from "node:events";
import { connect } from "node:net";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

// The port of dev:db in api/package.json, where pnpm dev runs DynamoDB Local.
export const DEV_DATABASE_PORT = 8000;

export const START_TIMEOUT_MS = 10_000;
const POLL_INTERVAL_MS = 250;

// Where DynamoDB Local keeps its tables: in api/.dynamodb-local/data, as dev:db in api/package.json does,
// or in memory, so that they disappear when DynamoDB Local stops.
export type DynamoDbLocalStorage = "disk" | "memory";

// True when a program accepts connections on the port. This doesn't check that the program is
// DynamoDB Local: a foreign program makes the caller fail later.
export const isPortAnswering = async (port: number) => {
  const socket = connect(port, "localhost");
  try {
    await once(socket, "connect");
    return true;
  } catch {
    return false;
  } finally {
    socket.destroy();
  }
};

// Runs from api/, so that DynamoDB Local writes dynamodb-local-metadata.json where git ignores it.
export const startDynamoDbLocal = (port: number, storage: DynamoDbLocalStorage) => {
  const apiFolder = fileURLToPath(new URL("..", import.meta.url));
  const storageArguments = storage === "disk" ? ["-sharedDb", "-dbPath", ".dynamodb-local/data"] : ["-inMemory"];
  const dynamoDbLocal = spawn(
    "java",
    [
      "-Djava.library.path=.dynamodb-local/DynamoDBLocal_lib",
      "-jar",
      ".dynamodb-local/DynamoDBLocal.jar",
      ...storageArguments,
      "-port",
      String(port),
      "-disableTelemetry",
    ],
    { cwd: apiFolder, stdio: "ignore" },
  );
  // Without a listener, a missing java command would crash the caller. The wait below then
  // reports that DynamoDB Local didn't answer, as for a missing DynamoDB Local.
  dynamoDbLocal.on("error", () => {});
  return dynamoDbLocal;
};

export const waitUntilAnswering = async (port: number) => {
  const deadline = Date.now() + START_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (await isPortAnswering(port)) {
      return true;
    }
    await sleep(POLL_INTERVAL_MS);
  }
  return false;
};

// Waits until the process has exited, so that its port is free for the next pnpm dev or test run.
export const stopDynamoDbLocal = async (dynamoDbLocal: ChildProcess) => {
  const hasExited = dynamoDbLocal.exitCode !== null || dynamoDbLocal.signalCode !== null;
  if (!hasExited) {
    const exited = once(dynamoDbLocal, "exit");
    dynamoDbLocal.kill();
    await exited;
  }
};

// Runs the step against the DynamoDB Local on the port. If none runs there, it starts one for the step.
export const withDynamoDbLocal = async (port: number, storage: DynamoDbLocalStorage, step: () => Promise<void>) => {
  if (await isPortAnswering(port)) {
    await step();
    return;
  }

  console.log("DynamoDB Local isn't running. Starting it…");
  const dynamoDbLocal = startDynamoDbLocal(port, storage);
  const answered = await waitUntilAnswering(port);
  // Also after a failure: a left-over java process would hold the port and break the next pnpm dev.
  try {
    if (answered) {
      await step();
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
};
