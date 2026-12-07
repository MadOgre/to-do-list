import { DynamoDBClient } from "@aws-sdk/client-dynamodb";

// The set of tables that the API reads and writes. DATABASE names it on a developer's machine.
// "deployed" is the Lambda's database: Terraform sets no DATABASE there, only each Resource's table name.
export type Database = "local" | "e2e" | "staging" | "prod" | "deployed";

export interface DatabaseClient {
  client: DynamoDBClient;
  needsAwsSignIn: boolean;
}

export const UNKNOWN_DATABASE_MESSAGE = "DATABASE must be local, e2e, staging or prod (see .env.example)";

// DynamoDB Local's fixed address, where pnpm dev starts it (dev:db in api/package.json).
const LOCAL_ENDPOINT = "http://localhost:8000";

// Only an absent DATABASE means the deployed database. An empty one, the line DATABASE= in .env, is unknown.
export const readDatabase = (env: NodeJS.ProcessEnv): Database => {
  const { DATABASE } = env;
  if (DATABASE === undefined) {
    return "deployed";
  }
  if (DATABASE === "local" || DATABASE === "e2e" || DATABASE === "staging" || DATABASE === "prod") {
    return DATABASE;
  }
  throw new Error(UNKNOWN_DATABASE_MESSAGE);
};

// local and e2e use DynamoDB Local, which accepts any credentials and region, so fake ones mean that no
// AWS sign-in is needed. staging and prod name the region of the real DynamoDB in AWS, because a
// developer's machine has no region of its own. The deployed Lambda gets its region and credentials from
// its own environment, through the SDK's defaults.
export const databaseClient = (database: Database): DatabaseClient => {
  if (database === "local" || database === "e2e") {
    const client = new DynamoDBClient({
      endpoint: LOCAL_ENDPOINT,
      region: "local",
      credentials: { accessKeyId: "local", secretAccessKey: "local" },
    });
    return { client, needsAwsSignIn: false };
  }
  if (database === "staging" || database === "prod") {
    return { client: new DynamoDBClient({ region: "us-east-1" }), needsAwsSignIn: true };
  }
  return { client: new DynamoDBClient(), needsAwsSignIn: false };
};
