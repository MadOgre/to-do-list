import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, ScanCommand } from "@aws-sdk/lib-dynamodb";
import { describe, expect, it } from "vitest";

import { deleteSeedOwnersTodos, seedStaging, seedStagingStopMessage, seedStagingTable, seedStagingWarning } from "../../dev/seed-staging.ts";
import { todosTable } from "../../src/resources/todos/todos-table.ts";

describe("Seed Staging's confirmation step", () => {
  it("warns that it deletes the Todos of both owner IDs in tdl-staging-todos and asks for yes", () => {
    expect(seedStagingWarning("7c1e9a52-0000-4000-8000-000000000000", "tdl-staging-todos")).toBe(
      'This deletes the Todos of the owner IDs 7c1e9a52-0000-4000-8000-000000000000 and "demo-owner" in the AWS table tdl-staging-todos, then writes the 6 Demo Todos under 7c1e9a52-0000-4000-8000-000000000000. Type yes to continue:',
    );
  });

  it("stops at y, YES and an empty line", () => {
    expect(seedStagingStopMessage("y")).toBe("Stopped. Nothing changed.");
    expect(seedStagingStopMessage("YES")).toBe("Stopped. Nothing changed.");
    expect(seedStagingStopMessage("")).toBe("Stopped. Nothing changed.");
  });

  it("stops at yes with a space, and at closed input with no line", () => {
    expect(seedStagingStopMessage("yes ")).toBe("Stopped. Nothing changed.");
    expect(seedStagingStopMessage(undefined)).toBe("Stopped. Nothing changed.");
  });

  it("continues at exactly yes", () => {
    expect(seedStagingStopMessage("yes")).toBeUndefined();
  });
});

// The fake stands in for DynamoDB, the system's boundary: a table that answers a scan, deletes by key and records puts.
const fakeStagingTable = (keys: { owner_id: string; todo_id: string }[]) => {
  const documentClient = DynamoDBDocumentClient.from(new DynamoDBClient({ region: "us-east-1" }));
  const putItems: Record<string, unknown>[] = [];
  documentClient.send = (command: { input: { TableName?: string; Key?: { owner_id: string; todo_id: string }; Item?: Record<string, unknown> } }) => {
    if (command instanceof ScanCommand) {
      return Promise.resolve({ Items: keys.map((key) => ({ ...key })) });
    }
    if (command.input.Item) {
      putItems.push({ ...command.input.Item, TableName: command.input.TableName });
      return Promise.resolve({});
    }
    const deleted = command.input.Key;
    const index = keys.findIndex((key) => key.owner_id === deleted?.owner_id && key.todo_id === deleted?.todo_id);
    if (index !== -1) {
      keys.splice(index, 1);
    }
    return Promise.resolve({});
  };
  return { documentClient, keys, putItems };
};

const OWNER = "7c1e9a52-0000-4000-8000-000000000000";

const stagingKeys = () => [
  { owner_id: "sub-bob", todo_id: "b1" },
  { owner_id: "sub-bob", todo_id: "b2" },
  { owner_id: "sub-bob", todo_id: "b3" },
  { owner_id: "demo-owner", todo_id: "d1" },
  { owner_id: "demo-owner", todo_id: "d2" },
  { owner_id: OWNER, todo_id: "o1" },
  { owner_id: OWNER, todo_id: "o2" },
  { owner_id: OWNER, todo_id: "o3" },
  { owner_id: OWNER, todo_id: "o4" },
];

describe("Seed Staging's delete", () => {
  it("deletes the Todos of the Seed's Owner and of demo-owner, and keeps other Users' Todos", async () => {
    const { documentClient, keys } = fakeStagingTable(stagingKeys());

    const todosDeleted = await deleteSeedOwnersTodos(documentClient, "tdl-staging-todos", OWNER);

    expect(todosDeleted).toBe(6);
    expect(keys).toEqual([
      { owner_id: "sub-bob", todo_id: "b1" },
      { owner_id: "sub-bob", todo_id: "b2" },
      { owner_id: "sub-bob", todo_id: "b3" },
    ]);
  });
});

// The login check calls the client's credentials and a DescribeTableCommand: this fake answers both.
const fakeLoggedInClient = () => {
  const client = new DynamoDBClient({ region: "us-east-1" });
  client.send = () => Promise.resolve({});
  client.config.credentials = () => Promise.resolve({ accessKeyId: "a", secretAccessKey: "b" });
  return client;
};

// The module's staging table, as Seed Staging's script asks for it, with the login fake as its client.
const fakeStagingTodosTable = (env: NodeJS.ProcessEnv) => ({
  ...todosTable("staging", env),
  client: fakeLoggedInClient(),
});

describe("Seed Staging", () => {
  it("clears the two owners' Todos and writes the six Demo Todos under the Owner, after yes", async () => {
    const { documentClient, keys, putItems } = fakeStagingTable(stagingKeys());
    const logged: string[] = [];

    await seedStaging({
      seedOwnerIdValue: OWNER,
      table: fakeStagingTodosTable({}),
      documentClient,
      readLine: () => Promise.resolve("yes"),
      log: (message) => logged.push(message),
    });

    expect(keys).toHaveLength(3);
    expect(putItems.map((item) => item.owner_id)).toEqual(Array(6).fill(OWNER));
    expect(logged.at(-1)).toBe("Deleted 6 Todos. Wrote 6 Todos.");
  });

  it("uses tdl-staging-todos in us-east-1, whatever DATABASE and TODOS_TABLE say", async () => {
    const table = seedStagingTable({ DATABASE: "local", TODOS_TABLE: "tdl-dev-todos" });

    expect(table.name).toBe("tdl-staging-todos");
    expect(await table.client.config.region()).toBe("us-east-1");
  });

  it("names tdl-staging-todos in the warning and writes to it", async () => {
    const { documentClient, putItems } = fakeStagingTable(stagingKeys());
    const logged: string[] = [];

    await seedStaging({
      seedOwnerIdValue: OWNER,
      table: fakeStagingTodosTable({}),
      documentClient,
      readLine: () => Promise.resolve("yes"),
      log: (message) => logged.push(message),
    });

    expect(logged[0]).toBe(
      `This deletes the Todos of the owner IDs ${OWNER} and "demo-owner" in the AWS table tdl-staging-todos, then writes the 6 Demo Todos under ${OWNER}. Type yes to continue:`,
    );
    expect(putItems.map((item) => item.TableName)).toEqual(Array(6).fill("tdl-staging-todos"));
  });

  it.each([undefined, ""])(
    "stops with a message before the warning, the yes and any table change when SEED_OWNER_ID is %j",
    async (value) => {
      const { documentClient, keys, putItems } = fakeStagingTable(stagingKeys());
      const logged: string[] = [];
      let linesRead = 0;

      await expect(
        seedStaging({
          seedOwnerIdValue: value,
          table: fakeStagingTodosTable({}),
          documentClient,
          readLine: () => {
            linesRead += 1;
            return Promise.resolve("yes");
          },
          log: (message) => logged.push(message),
        }),
      ).rejects.toThrow("SEED_OWNER_ID must be set in the root .env (see .env.example)");

      expect(logged).toEqual([]);
      expect(linesRead).toBe(0);
      expect(keys).toHaveLength(9);
      expect(putItems).toEqual([]);
    },
  );
});
