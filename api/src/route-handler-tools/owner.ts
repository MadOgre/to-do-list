import type { APIGatewayProxyEventV2WithJWTAuthorizer } from "aws-lambda";

// The Owner of the request: the sub claim of the access token.
// API Gateway's JWT authorizer, or the dev server, puts the claims in the event, and a request without a sub never gets here.
export const readOwnerId = (event: APIGatewayProxyEventV2WithJWTAuthorizer) =>
  String(event.requestContext.authorizer.jwt.claims.sub);
