import { afterEach, describe, expect, it, vi } from "vitest";

import { readDatabase } from "../../../src/database/database.ts";
import { todosTable } from "../../../src/resources/todos/todos-table.ts";

// The Repository's way to ask: read the database from the environment, then ask for its todos table.
const todosTableFor = (env: NodeJS.ProcessEnv) => todosTable(readDatabase(env), env);

describe("todosTable", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("uses tdl-dev-todos in DynamoDB Local, with no AWS sign-in, for local", async () => {
    const table = todosTableFor({ DATABASE: "local" });

    expect(table.name).toBe("tdl-dev-todos");
    expect(await table.client.config.endpoint?.()).toMatchObject({ protocol: "http:", hostname: "localhost", port: 8000 });
    expect(await table.client.config.region()).toBe("local");
    expect(await table.client.config.credentials()).toMatchObject({ accessKeyId: "local", secretAccessKey: "local" });
    expect(table.needsAwsSignIn).toBe(false);
  });

  it("uses tdl-e2e-todos in DynamoDB Local, with no AWS sign-in, for e2e", async () => {
    const table = todosTableFor({ DATABASE: "e2e" });

    expect(table.name).toBe("tdl-e2e-todos");
    expect(await table.client.config.endpoint?.()).toMatchObject({ protocol: "http:", hostname: "localhost", port: 8000 });
    expect(await table.client.config.region()).toBe("local");
    expect(await table.client.config.credentials()).toMatchObject({ accessKeyId: "local", secretAccessKey: "local" });
    expect(table.needsAwsSignIn).toBe(false);
  });

  it("uses tdl-staging-todos in the real DynamoDB in us-east-1, with an AWS sign-in, for staging", async () => {
    const table = todosTableFor({ DATABASE: "staging" });

    expect(table.name).toBe("tdl-staging-todos");
    expect(table.client.config.endpoint).toBeUndefined();
    expect(await table.client.config.region()).toBe("us-east-1");
    expect(table.needsAwsSignIn).toBe(true);
  });

  it("uses tdl-prod-todos in the real DynamoDB in us-east-1, with an AWS sign-in, for prod", async () => {
    const table = todosTableFor({ DATABASE: "prod" });

    expect(table.name).toBe("tdl-prod-todos");
    expect(table.client.config.endpoint).toBeUndefined();
    expect(await table.client.config.region()).toBe("us-east-1");
    expect(table.needsAwsSignIn).toBe(true);
  });

  it("uses the table that TODOS_TABLE names, with the SDK's default settings, for the deployed database", async () => {
    // The SDK's defaults read the region and the credentials from the Lambda's environment.
    vi.stubEnv("AWS_REGION", "eu-west-2");
    vi.stubEnv("AWS_ACCESS_KEY_ID", "lambda-key");
    vi.stubEnv("AWS_SECRET_ACCESS_KEY", "lambda-secret");

    const table = todosTableFor({ TODOS_TABLE: "tdl-staging-todos" });

    expect(table.name).toBe("tdl-staging-todos");
    expect(table.client.config.endpoint).toBeUndefined();
    expect(await table.client.config.region()).toBe("eu-west-2");
    expect(await table.client.config.credentials()).toMatchObject({ accessKeyId: "lambda-key", secretAccessKey: "lambda-secret" });
  });

  it("stops with the DATABASE message when neither DATABASE nor TODOS_TABLE is set", () => {
    expect(() => todosTableFor({})).toThrow("DATABASE must be local, e2e, staging or prod (see .env.example)");
  });

  it("ignores a leftover TODOS_TABLE for staging", () => {
    expect(todosTableFor({ DATABASE: "staging", TODOS_TABLE: "tdl-prod-todos" }).name).toBe("tdl-staging-todos");
  });

  it("ignores a leftover TODOS_TABLE for local", () => {
    expect(todosTableFor({ DATABASE: "local", TODOS_TABLE: "tdl-e2e-todos" }).name).toBe("tdl-dev-todos");
  });

  it("stops with the DATABASE message when TODOS_TABLE is empty for the deployed database", () => {
    expect(() => todosTableFor({ TODOS_TABLE: "" })).toThrow("DATABASE must be local, e2e, staging or prod (see .env.example)");
  });
});
