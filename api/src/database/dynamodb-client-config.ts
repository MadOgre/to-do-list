import type { DynamoDBClientConfig } from "@aws-sdk/client-dynamodb";

// DynamoDB Local's fixed address, where pnpm dev starts it (dev:db in api/package.json).
const LOCAL_ENDPOINT = "http://localhost:8000";

// The DynamoDB client's settings for a DATABASE value, from the root .env.
// "local" sends the client to DynamoDB Local, which accepts any credentials and region, so fake ones
// mean that no AWS login is needed. "staging" and "prod" name the region of the real DynamoDB in AWS,
// because a developer's machine has no region of its own. Every other value, and no value, as in the
// deployed Lambda, gives the SDK's defaults. Only the dev server refuses an unknown value.
export const dynamoDbClientConfig = (database: string | undefined): DynamoDBClientConfig => {
  if (database === "local") {
    return {
      endpoint: LOCAL_ENDPOINT,
      region: "local",
      credentials: { accessKeyId: "local", secretAccessKey: "local" },
    };
  }
  if (database === "staging" || database === "prod") {
    return { region: "us-east-1" };
  }
  return {};
};
