// pnpm invoke runs the built bundle before a deploy, and DynamoDB Local is enough for that.
// Debugging with real data is the dev server's job, which warns at startup for prod.
export const checkInvokeDatabase = (env: NodeJS.ProcessEnv) => {
  if (env.DATABASE !== "local") {
    throw new Error("pnpm invoke runs only with DATABASE=local (see .env.example)");
  }
};
