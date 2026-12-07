import type { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import type { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { afterEach, describe, expect, it, vi } from "vitest";

import { resetTable, resetTodosTable } from "../../dev/reset-local-db.ts";

const SEED_OWNER_ID = "7c1e9a52-0000-4000-8000-000000000000";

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

// The script's own steps, without DynamoDB Local: the checks of the environment, then the reset.
// Returns the table that the script would reset, with the client that it would use.
const resetWith = async (env: NodeJS.ProcessEnv) => {
  const { client, documentClient } = fakeClients();
  const table = resetTable(env);
  await resetTodosTable(client, documentClient, table.name, env.SEED_OWNER_ID);
  return table;
};

// Runs the script as pnpm db:reset does, but with only the given variables, and returns what it printed.
const runResetScript = async (env: NodeJS.ProcessEnv) => {
  const apiFolder = fileURLToPath(new URL("../..", import.meta.url));
  try {
    await promisify(execFile)(process.execPath, ["dev/reset-local-db.ts"], { cwd: apiFolder, env: { PATH: process.env.PATH, ...env } });
    return { failed: false, stdout: "", stderr: "" };
  } catch (error) {
    const { stdout, stderr } = error as { stdout: string; stderr: string };
    return { failed: true, stdout, stderr };
  }
};

describe("Reset Local Database's table", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("resets tdl-dev-todos for DATABASE=local", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});

    await resetWith({ DATABASE: "local", SEED_OWNER_ID });

    expect(log).toHaveBeenCalledWith("Reset tdl-dev-todos: 6 Todos written.");
  });

  it("resets tdl-e2e-todos for DATABASE=e2e", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});

    await resetWith({ DATABASE: "e2e", SEED_OWNER_ID });

    expect(log).toHaveBeenCalledWith("Reset tdl-e2e-todos: 6 Todos written.");
  });

  it("resets tdl-dev-todos in DynamoDB Local for DATABASE=staging", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});

    const table = await resetWith({ DATABASE: "staging", SEED_OWNER_ID });

    expect(log).toHaveBeenCalledWith("Reset tdl-dev-todos: 6 Todos written.");
    expect(await table.client.config.endpoint?.()).toMatchObject({ protocol: "http:", hostname: "localhost", port: 8000 });
    expect(table.needsAwsSignIn).toBe(false);
  });

  it("stops with the DATABASE message when DATABASE is missing", async () => {
    const { failed, stdout, stderr } = await runResetScript({ SEED_OWNER_ID });

    expect(failed).toBe(true);
    expect(stderr).toContain("DATABASE must be local, e2e, staging or prod (see .env.example)");
    expect(stdout).toBe("");
  });

  it("stops with the SEED_OWNER_ID message first when DATABASE and SEED_OWNER_ID are both missing", async () => {
    const { failed, stdout, stderr } = await runResetScript({});

    expect(failed).toBe(true);
    expect(stderr).toContain(MISSING_MESSAGE);
    expect(stderr).not.toContain("DATABASE must be");
    expect(stdout).toBe("");
  });

  it("stops with the DATABASE message when DATABASE is missing, also when TODOS_TABLE is set", () => {
    expect(() => resetTable({ SEED_OWNER_ID, TODOS_TABLE: "tdl-dev-todos" })).toThrow(
      "DATABASE must be local, e2e, staging or prod (see .env.example)",
    );
  });
});
