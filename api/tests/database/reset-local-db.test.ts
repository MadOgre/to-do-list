import type { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import type { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { describe, expect, it } from "vitest";

import { resetTodosTable } from "../../dev/reset-local-db.ts";

const MISSING_MESSAGE = "SEED_OWNER_ID must be set in the root .env (see .env.example)";

// The fakes stand in for DynamoDB, the system's boundary: they record each command that the reset sends.
const fakeClients = () => {
  const tableCommands: string[] = [];
  const items: Record<string, unknown>[] = [];
  const client = {
    send: (command: { constructor: { name: string } }) => {
      tableCommands.push(command.constructor.name);
      return Promise.resolve({});
    },
  } as unknown as DynamoDBClient;
  const documentClient = {
    send: (command: { input: { Item: Record<string, unknown> } }) => {
      items.push(command.input.Item);
      return Promise.resolve({});
    },
  } as unknown as DynamoDBDocumentClient;
  return { client, documentClient, tableCommands, items };
};

describe("Reset Local Database", () => {
  it("writes the six Demo Todos under the owner that SEED_OWNER_ID names", async () => {
    const { client, documentClient, tableCommands, items } = fakeClients();

    await resetTodosTable(client, documentClient, "tdl-dev-todos", "7c1e9a52-0000-4000-8000-000000000000");

    expect(tableCommands).toEqual(["DeleteTableCommand", "CreateTableCommand"]);
    expect(items.map((item) => item.owner_id)).toEqual(Array(6).fill("7c1e9a52-0000-4000-8000-000000000000"));
  });

  it.each([undefined, ""])("stops with a message before it changes the table when SEED_OWNER_ID is %j", async (value) => {
    const { client, documentClient, tableCommands, items } = fakeClients();

    await expect(resetTodosTable(client, documentClient, "tdl-dev-todos", value)).rejects.toThrow(MISSING_MESSAGE);

    expect(tableCommands).toEqual([]);
    expect(items).toEqual([]);
  });
});
