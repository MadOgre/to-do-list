import { type DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";

import { TODOS_SEED } from "./todos.ts";

// Writes every Todo of the Seed, with its fixed ID, into the table. Returns how many Todos it wrote.
// Reset Local Database and Seed Staging both call it, so a change to the Seed reaches both.
export const writeTodosSeed = async (documentClient: DynamoDBDocumentClient, tableName: string) => {
  let todosWritten = 0;
  for (const [ownerId, todos] of Object.entries(TODOS_SEED)) {
    for (const todo of todos) {
      await documentClient.send(new PutCommand({ TableName: tableName, Item: { owner_id: ownerId, ...todo } }));
      todosWritten += 1;
    }
  }
  return todosWritten;
};
