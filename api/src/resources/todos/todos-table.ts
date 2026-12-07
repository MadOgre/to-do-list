import { type Database, databaseClient, type DatabaseClient, UNKNOWN_DATABASE_MESSAGE } from "../../database/database.ts";

export interface TodosTable extends DatabaseClient {
  name: string;
}

// When DATABASE is set, it alone chooses the table (ADR 0008), so a TODOS_TABLE left over in an old .env
// can't send a write to another table. Only the deployed Lambda reads TODOS_TABLE, which Terraform sets.
// A missing TODOS_TABLE there gets the DATABASE message, because a developer who sees it has no DATABASE,
// and .env.example has no TODOS_TABLE.
export const todosTable = (database: Database, env: NodeJS.ProcessEnv): TodosTable => {
  if (database === "deployed") {
    if (!env.TODOS_TABLE) {
      throw new Error(UNKNOWN_DATABASE_MESSAGE);
    }
    return { name: env.TODOS_TABLE, ...databaseClient(database) };
  }
  const tableNamePart = database === "local" ? "dev" : database;
  return { name: `tdl-${tableNamePart}-todos`, ...databaseClient(database) };
};
