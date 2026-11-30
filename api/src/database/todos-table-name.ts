// The todos table for a DATABASE value and a TODOS_TABLE value, both from the environment.
// For AWS, DATABASE alone chooses the table (ADR 0008), so a TODOS_TABLE left over from other work
// can't send staging to Production's data. TODOS_TABLE chooses only among DynamoDB Local's tables, and
// it is the deployed Lambda's table: Terraform sets TODOS_TABLE there, and no DATABASE.
export const todosTableName = (database: string | undefined, todosTable: string | undefined) => {
  if (database === "staging") {
    return "tdl-staging-todos";
  }
  if (database === "prod") {
    return "tdl-prod-todos";
  }
  if (!todosTable) {
    throw new Error("TODOS_TABLE environment variable must be set");
  }
  return todosTable;
};
