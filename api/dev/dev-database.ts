export type DevDatabase = "local" | "staging";

// The dev server's check of DATABASE from the root .env. There is no default, so nobody reaches AWS without meaning to.
// The deployed Lambda never gets DATABASE, so only the dev server refuses a missing or unknown value.
export const devDatabase = (database: string | undefined): DevDatabase => {
  if (database !== "local" && database !== "staging") {
    throw new Error("DATABASE must be local or staging (see .env.example)");
  }
  return database;
};
