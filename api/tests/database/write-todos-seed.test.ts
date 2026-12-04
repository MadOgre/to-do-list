import type { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { describe, expect, it } from "vitest";

import { writeTodosSeed } from "../../dev/seeds/write-todos-seed.ts";

// The fake stands in for DynamoDB, the system's boundary: it records each item that a PutCommand writes.
const fakeDocumentClient = () => {
  const items: Record<string, unknown>[] = [];
  const documentClient = {
    send: (command: { input: { Item: Record<string, unknown> } }) => {
      items.push(command.input.Item);
      return Promise.resolve({});
    },
  } as unknown as DynamoDBDocumentClient;
  return { documentClient, items };
};

describe("writeTodosSeed", () => {
  it("writes the six Demo Todos under the Seed's Owner and never under demo-owner", async () => {
    const { documentClient, items } = fakeDocumentClient();

    const todosWritten = await writeTodosSeed(documentClient, "tdl-dev-todos", "7c1e9a52-0000-4000-8000-000000000000");

    expect(todosWritten).toBe(6);
    expect(items.map((item) => item.owner_id)).toEqual(Array(6).fill("7c1e9a52-0000-4000-8000-000000000000"));
    expect(items.map((item) => item.title)).toEqual([
      "Complete online JavaScript course",
      "Jog around the park 3x",
      "10 minutes meditation",
      "Read for 1 hour",
      "Pick up groceries",
      "Complete Todo App on Frontend Mentor",
    ]);
  });
});
