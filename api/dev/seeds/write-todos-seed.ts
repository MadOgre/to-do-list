import { type DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";

import { DEMO_TODOS } from "./todos.ts";

// Writes every Demo Todo, with its fixed ID and the given Owner, into the table. Returns how many Todos it wrote.
// Reset Local Database and Seed Staging both call it, so a change to the Seed reaches both.
export const writeTodosSeed = async (documentClient: DynamoDBDocumentClient, tableName: string, ownerId: string) => {
  for (const todo of DEMO_TODOS) {
    await documentClient.send(new PutCommand({ TableName: tableName, Item: { owner_id: ownerId, ...todo } }));
  }
  return DEMO_TODOS.length;
};
