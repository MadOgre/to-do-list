// The Owner of the Demo Todos: the sub claim of the developer's own Staging User, from SEED_OWNER_ID in the root .env.
export const seedOwnerId = (value: string | undefined) => {
  if (value === undefined || value === "") {
    throw new Error("SEED_OWNER_ID must be set in the root .env (see .env.example)");
  }
  return value;
};
