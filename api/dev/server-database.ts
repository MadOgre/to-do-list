import { type Database, readDatabase, UNKNOWN_DATABASE_MESSAGE } from "../src/database/database.ts";

// The dev server's check of DATABASE from the root .env. The deployed database has no default here,
// so nobody reaches AWS without meaning to: an absent DATABASE stops the server, as an unknown one does.
export const serverDatabase = (env: NodeJS.ProcessEnv): Exclude<Database, "deployed"> => {
  const database = readDatabase(env);
  if (database === "deployed") {
    throw new Error(UNKNOWN_DATABASE_MESSAGE);
  }
  return database;
};
