// The local dev server: runs the real router (src/router/router.ts, through src/index.ts) on your machine.
// Express plays API Gateway's part: it matches routes.json's routes, builds the event
// the function would get, and turns the function's result into an HTTP response.
import type { APIGatewayProxyEventV2WithJWTAuthorizer, APIGatewayProxyStructuredResultV2 } from "aws-lambda";
import express, { type NextFunction, type Request, type Response } from "express";
import { randomUUID } from "node:crypto";

import { databaseClient } from "../src/database/database.ts";
import { handler } from "../src/index.ts";
import { type HttpMethod, routes } from "../src/router/routes.ts";
import { isCredentialsError } from "./aws-credentials-error.ts";
import { devAuth, readToken, type TokenClaims } from "./dev-auth.ts";
import { makeLocalContext } from "./local-context.ts";
import { serverDatabase } from "./server-database.ts";

// A fixed port, as Vite's 9000 and DynamoDB Local's 8000 are. Vite's proxy (frontend/vite.config.ts) names it too.
const API_PORT = 3000;

const DATABASE = serverDatabase(process.env);
// The same client settings as the todos routes' requests, so the sign-in check sees what the requests will see.
const { client: DATABASE_CLIENT, needsAwsSignIn: NEEDS_AWS_LOGIN } = databaseClient(DATABASE);
// DEV_AUTH=e2e makes every request act as e2e-user, with a token or with none. Only the e2e config sets it.
const E2E_AUTH = devAuth(process.env.DEV_AUTH, NEEDS_AWS_LOGIN);

// A warning, not a typed yes: a prompt would block pnpm dev, which runs this server next to Vite and DynamoDB Local.
if (DATABASE === "prod") {
  console.warn("DATABASE=prod: the todos routes read and change Production's real data.");
}

const NOT_LOGGED_IN_MESSAGE =
  "Not logged in to AWS. Run `aws login` in another terminal, then try your request again. If it still fails, restart the server.";

// Warn at startup when AWS credentials can't be loaded, and keep running: logging in usually fixes it without a restart.
// This only loads them: no request goes to AWS.
if (NEEDS_AWS_LOGIN) {
  try {
    await DATABASE_CLIENT.config.credentials();
  } catch {
    console.error(NOT_LOGGED_IN_MESSAGE);
  }
}

type ExpressMethod = "get" | "put" | "post" | "delete" | "patch";

const EXPRESS_METHODS: Record<HttpMethod, ExpressMethod> = {
  GET: "get",
  PUT: "put",
  POST: "post",
  DELETE: "delete",
  PATCH: "patch",
};

// routes.json writes path variables as {id}; Express writes them as :id.
const toExpressPath = (path: string) => path.replaceAll("{", ":").replaceAll("}", "");

// Header values Node gives as arrays are joined with commas, as API Gateway does.
const toEventHeaders = (req: Request) => {
  const headers: Record<string, string> = {};
  for (const [name, value] of Object.entries(req.headers)) {
    if (value !== undefined) {
      headers[name] = Array.isArray(value) ? value.join(",") : value;
    }
  }
  return headers;
};

const toEvent = (req: Request, routeKey: string, requestId: string, claims: TokenClaims): APIGatewayProxyEventV2WithJWTAuthorizer => {
  const url = new URL(req.originalUrl, "http://localhost");
  const now = new Date();

  const event: APIGatewayProxyEventV2WithJWTAuthorizer = {
    version: "2.0",
    routeKey,
    rawPath: url.pathname,
    rawQueryString: url.search.slice(1),
    headers: toEventHeaders(req),
    requestContext: {
      // Where API Gateway's JWT authorizer puts the token's claims.
      authorizer: { jwt: { claims, scopes: null } },
      accountId: "local",
      apiId: "local",
      domainName: req.get("host") ?? "localhost",
      domainPrefix: "localhost",
      http: {
        method: req.method,
        path: url.pathname,
        protocol: `HTTP/${req.httpVersion}`,
        sourceIp: req.ip ?? "",
        userAgent: req.get("user-agent") ?? "",
      },
      requestId,
      routeKey,
      stage: "$default",
      time: now.toISOString(),
      timeEpoch: now.getTime(),
    },
    isBase64Encoded: false,
  };

  // Duplicate query parameters are joined with commas, as API Gateway does.
  if (url.search !== "") {
    const query: Record<string, string> = {};
    for (const name of url.searchParams.keys()) {
      query[name] = url.searchParams.getAll(name).join(",");
    }
    event.queryStringParameters = query;
  }

  // Express types a path variable as a string, or a list for wildcard paths, which routes.json doesn't use.
  const pathParameters: Record<string, string> = {};
  for (const [name, value] of Object.entries(req.params)) {
    if (typeof value === "string") {
      pathParameters[name] = value;
    }
  }
  if (Object.keys(pathParameters).length > 0) {
    event.pathParameters = pathParameters;
  }

  // express.raw gives the body as bytes (a Buffer), or undefined when there's none.
  if (Buffer.isBuffer(req.body) && req.body.length > 0) {
    if (req.is("text/*")) {
      event.body = req.body.toString("utf8");
    } else {
      event.body = req.body.toString("base64");
      event.isBase64Encoded = true;
    }
  }

  return event;
};

const sendResult = (res: Response, result: APIGatewayProxyStructuredResultV2) => {
  res.status(result.statusCode ?? 200);
  for (const [name, value] of Object.entries(result.headers ?? {})) {
    res.setHeader(name, String(value));
  }
  if (result.body === undefined) {
    res.end();
    return;
  }
  // res.end, not res.send: send would add a content type and an ETag the real API doesn't.
  res.end(result.isBase64Encoded ? Buffer.from(result.body, "base64") : result.body);
};

// API Gateway's own answers, such as {"message":"Not Found"}.
const sendGatewayError = (res: Response, statusCode: number, message: string) => {
  res.status(statusCode).setHeader("content-type", "application/json").end(JSON.stringify({ message }));
};

const app = express();
app.disable("x-powered-by");
app.use(express.raw({ type: () => true, limit: "6mb" }));

for (const route of routes) {
  const routeKey = `${route.method} ${route.path}`;
  const method = EXPRESS_METHODS[route.method];

  app[method](toExpressPath(route.path), async (req: Request, res: Response) => {
    const requestId = randomUUID();
    res.setHeader("apigw-requestid", requestId);
    // The authorizer runs first: a request with no valid token never reaches the function.
    const token = readToken(req.get("authorization"), E2E_AUTH);
    if ("unauthorized" in token) {
      res.status(token.unauthorized.statusCode).setHeader("content-type", "application/json").end(token.unauthorized.body);
      return;
    }
    const result = await handler(toEvent(req, routeKey, requestId, token.claims), makeLocalContext(randomUUID()));
    sendResult(res, result);
  });
}

// No route matched: API Gateway answers 404 without calling the function.
app.use((req: Request, res: Response) => {
  res.setHeader("apigw-requestid", randomUUID());
  sendGatewayError(res, 404, "Not Found");
});

// The function threw: API Gateway answers 500, and the error is only in the logs.
// Express treats a function as an error handler only when it takes four parameters, so `next` stays unused.
// A login can also end while the server runs: isCredentialsError recognizes the errors that say so.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((error: unknown, req: Request, res: Response, next: NextFunction) => {
  if (NEEDS_AWS_LOGIN && isCredentialsError(error)) {
    console.error(NOT_LOGGED_IN_MESSAGE);
  } else {
    console.error(error);
  }
  sendGatewayError(res, 500, "Internal Server Error");
});

// Only this machine can reach the server: it runs with your AWS credentials, so others on your network mustn't.
app.listen(API_PORT, "localhost", (error) => {
  if (error) {
    throw error;
  }
  console.log(`Local API on http://localhost:${API_PORT}`);
});
