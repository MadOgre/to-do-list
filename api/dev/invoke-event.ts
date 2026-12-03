// Adds the Owner to a sample event, as API Gateway's JWT authorizer would: SEED_OWNER_ID becomes the token's sub claim.
// A sample event is parsed JSON, so it can hold anything.
export const withOwner = <Event extends { requestContext?: object }>(event: Event, seedOwnerId: string | undefined) => {
  if (seedOwnerId === undefined || seedOwnerId === "") {
    throw new Error("SEED_OWNER_ID must be set in the root .env (see .env.example)");
  }

  return {
    ...event,
    requestContext: { ...event.requestContext, authorizer: { jwt: { claims: { sub: seedOwnerId }, scopes: null } } },
  };
};
