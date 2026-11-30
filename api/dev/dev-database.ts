export type DevDatabase = "local" | "staging" | "prod";

// The dev server's check of DATABASE from the root .env. There is no default, so nobody reaches AWS without meaning to.
// The deployed Lambda never gets DATABASE, so only the dev server refuses a missing or unknown value.
export const devDatabase = (database: string | undefined): DevDatabase => {
  if (database !== "local" && database !== "staging" && database !== "prod") {
    throw new Error("DATABASE must be local, staging or prod (see .env.example)");
  }
  return database;
};

// Only DynamoDB Local takes fake credentials: every other database needs an AWS login.
export const usesAws = (database: DevDatabase) => database !== "local";

// pnpm invoke runs the built bundle before a deploy, and DynamoDB Local is enough for that.
// Debugging with real data is the dev server's job, which warns at startup for prod.
export const checkInvokeDatabase = (database: string | undefined) => {
  if (database !== "local") {
    throw new Error("pnpm invoke runs only with DATABASE=local (see .env.example)");
  }
};
