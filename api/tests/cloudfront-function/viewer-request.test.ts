import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it } from "vitest";

interface ViewerRequest {
  method: string;
  uri: string;
  querystring: Record<string, { value: string }>;
  headers: Record<string, { value: string }>;
  cookies: Record<string, { value: string }>;
}

interface ViewerRequestEvent {
  version: "1.0";
  context: { eventType: "viewer-request" };
  viewer: { ip: string };
  request: ViewerRequest;
}

interface ViewerResponse {
  statusCode: number;
  statusDescription: string;
  headers: Record<string, { value: string }>;
  body: string;
}

type ViewerRequestHandler = (event: ViewerRequestEvent) => Promise<ViewerRequest | ViewerResponse>;

// The stand-in for the KeyValueStore handle that the runtime's `cloudfront` module gives through cf.kvs(). Like the
// real store, get() rejects when the key doesn't exist.
interface KeyValueStore {
  get: (key: string) => Promise<string>;
}

const storeWithPassword = (password: string): KeyValueStore => ({
  get: (key) =>
    key === "password" ? Promise.resolve(password) : Promise.reject(new Error(`The key ${key} doesn't exist`)),
});

const storeWithoutPassword: KeyValueStore = {
  get: (key) => Promise.reject(new Error(`The key ${key} doesn't exist`)),
};

const storeThatFails: KeyValueStore = {
  get: () => Promise.reject(new Error("The KeyValueStore can't be read")),
};

const functionSource = readFileSync(new URL("../../cloudfront-function/viewer-request.js", import.meta.url), "utf8");

// Fills the template as Terraform's templatefile() does: "$${" and "%%{" become "${" and "%{", and "${name}" becomes the
// variable's value. templatefile() fails on any other "${" or "%{", so this function throws on one too.
const renderTemplate = (template: string, variables: Record<string, string>): string =>
  template.replaceAll(
    /\$\$\{|%%\{|\$\{([A-Za-z_][\w-]*)\}|\$\{|%\{/g,
    (sequence: string, variableName: string | undefined, offset: number) => {
      if (sequence === "$${" || sequence === "%%{") {
        return sequence.slice(1);
      }
      const value = variableName === undefined ? undefined : variables[variableName];
      if (value !== undefined) {
        return value;
      }
      throw new Error(`templatefile() can't render the "${sequence}" at offset ${offset} of the function's source`);
    },
  );

// A CloudFront Function can't use `export`, so the test runs the source as a script and takes `handler` from its globals.
// A script can't hold an `import`, so the test removes the import of the runtime's `cloudfront` module and puts `cf` in
// the globals, with a stand-in store. A new vm context has no atob(), so the test gives it Node's, which the runtime
// also has. templatefile() writes a bool as "true" or "false".
const loadHandler = (basicAuthEnabled: boolean, store: KeyValueStore = storeWithoutPassword): ViewerRequestHandler => {
  const filledSource = renderTemplate(functionSource, { basic_auth_enabled: String(basicAuthEnabled) });
  const scriptSource = filledSource.replace('import cf from "cloudfront";', "");
  const sandbox: { handler?: ViewerRequestHandler; cf: { kvs: () => KeyValueStore }; atob: typeof atob } = {
    cf: { kvs: () => store },
    atob,
  };
  vm.runInNewContext(scriptSource, sandbox);
  if (sandbox.handler === undefined) {
    throw new Error("The function's source defines no handler");
  }
  return sandbox.handler;
};

const viewerRequest = (uri: string, querystring: ViewerRequest["querystring"] = {}): ViewerRequestEvent => ({
  version: "1.0",
  context: { eventType: "viewer-request" },
  viewer: { ip: "198.51.100.7" },
  request: { method: "GET", uri, querystring, headers: {}, cookies: {} },
});

// The Authorization header's value as a browser sends it: the scheme, then base64 of "user:password".
const basicCredentials = (userName: string, password: string): string =>
  `Basic ${Buffer.from(`${userName}:${password}`).toString("base64")}`;

const withAuthorization = (event: ViewerRequestEvent, authorization: string): ViewerRequestEvent => ({
  ...event,
  request: { ...event.request, headers: { authorization: { value: authorization } } },
});

// The cloudfront-js-2.0 runtime rejects syntax that its reference doesn't list, and Node's vm runs that syntax without
// a complaint. These checks read the source for the constructs that the runtime rejected or that its reference leaves
// out. They catch only these patterns, not every unsupported feature: test-function on the deployed function is the
// full check.
describe("the CloudFront Function's source, for the cloudfront-js-2.0 runtime", () => {
  const codeWithoutComments = functionSource.replaceAll(/\/\/.*$/gm, "");

  it("declares no variable with a destructuring pattern", () => {
    expect(codeWithoutComments).not.toMatch(/\b(?:const|let|var)\s*[[{]/);
  });

  it("gives every catch a variable", () => {
    expect(codeWithoutComments).not.toMatch(/\bcatch\s*\{/);
  });

  it("has no async arrow function, because the runtime doesn't support async closures", () => {
    expect(codeWithoutComments).not.toMatch(/\basync\s*(?:\([^)]*\)|\w+)\s*=>/);
  });
});

describe("the CloudFront Function on the viewer request", () => {
  const handler = loadHandler(false);

  it("sends the home path to index.html, so the Home Page loads", async () => {
    const request = await handler(viewerRequest("/"));

    expect(request).toMatchObject({ uri: "/index.html" });
  });

  it("sends an unknown page path to index.html, so the app shows its NotFound Page", async () => {
    const request = await handler(viewerRequest("/anything"));

    expect(request).toMatchObject({ uri: "/index.html" });
  });

  it("sends the home path to index.html again on a reload", async () => {
    await handler(viewerRequest("/"));
    const reloadRequest = await handler(viewerRequest("/"));

    expect(reloadRequest).toMatchObject({ uri: "/index.html" });
  });

  it("sends /api with no slash to index.html, because only paths under /api/ go to the API", async () => {
    const request = await handler(viewerRequest("/api"));

    expect(request).toMatchObject({ uri: "/index.html" });
  });

  it("passes a missing file on unchanged, so the bucket answers 403 and not index.html", async () => {
    const request = await handler(viewerRequest("/assets/missing.js"));

    expect(request).toMatchObject({ uri: "/assets/missing.js" });
  });

  it("passes a page path with a dot on unchanged, because a dot looks like a file extension", async () => {
    const request = await handler(viewerRequest("/my.page"));

    expect(request).toMatchObject({ uri: "/my.page" });
  });

  it("sends a page path to index.html when only an earlier segment has a dot", async () => {
    const request = await handler(viewerRequest("/v1.2/anything"));

    expect(request).toMatchObject({ uri: "/index.html" });
  });

  it("passes a path under /api/ on unchanged, with its query string", async () => {
    const request = await handler(viewerRequest("/api/todos", { completed: { value: "true" } }));

    expect(request).toEqual({
      method: "GET",
      uri: "/api/todos",
      querystring: { completed: { value: "true" } },
      headers: {},
      cookies: {},
    });
  });
});

describe("the CloudFront Function with basic_auth_enabled = false", () => {
  it("skips the password and still sends a page path to index.html, so no sign-in box shows", async () => {
    const handlerWithoutCheck = loadHandler(false);

    const result = await handlerWithoutCheck(viewerRequest("/anything"));

    expect(result).not.toHaveProperty("statusCode");
    expect(result).toMatchObject({ uri: "/index.html" });
  });
});

describe("the CloudFront Function with basic_auth_enabled = true", () => {
  const handler = loadHandler(true, storeWithPassword("orange-cat"));

  it("answers a page request with no password with 401 and the sign-in box named Staging", async () => {
    const response = await handler(viewerRequest("/"));

    expect(response).toMatchObject({
      statusCode: 401,
      headers: { "www-authenticate": { value: 'Basic realm="Staging"' } },
    });
  });

  it("answers an API request with no password with 401 and the body, so no Todos come back", async () => {
    const response = await handler(viewerRequest("/api/todos"));

    expect(response).toMatchObject({ statusCode: 401, body: "Staging needs a password." });
  });

  it("answers a wrong password with 401, so the sign-in box shows again", async () => {
    const response = await handler(withAuthorization(viewerRequest("/"), basicCredentials("me", "orange-dog")));

    expect(response).toMatchObject({
      statusCode: 401,
      headers: { "www-authenticate": { value: 'Basic realm="Staging"' } },
    });
  });

  it("answers with 401 while the KeyValueStore has no password key, even for orange-cat", async () => {
    const handlerWithoutStoredPassword = loadHandler(true, storeWithoutPassword);

    const response = await handlerWithoutStoredPassword(
      withAuthorization(viewerRequest("/"), basicCredentials("me", "orange-cat")),
    );

    expect(response).toMatchObject({ statusCode: 401 });
  });

  it("sends the right password with any user name to the Home Page", async () => {
    const request = await handler(withAuthorization(viewerRequest("/"), basicCredentials("me", "orange-cat")));

    expect(request).toMatchObject({ uri: "/index.html" });
  });

  it("sends the right password with no user name to the Home Page", async () => {
    const request = await handler(withAuthorization(viewerRequest("/"), basicCredentials("", "orange-cat")));

    expect(request).toMatchObject({ uri: "/index.html" });
  });

  it("shows the page Staging needs a password. when the visitor presses Cancel in the sign-in box", async () => {
    // Cancel makes the browser show the body of the 401 that it already got for the request with no password.
    const response = await handler(viewerRequest("/"));

    expect(response).toMatchObject({ statusCode: 401, body: "Staging needs a password." });
  });

  it("passes the app's own API requests with the right password on unchanged, so no second sign-in box shows", async () => {
    const authorization = basicCredentials("me", "orange-cat");
    const addTodo = withAuthorization(viewerRequest("/api/todos"), authorization);
    addTodo.request.method = "POST";
    const completeTodo = withAuthorization(viewerRequest("/api/todos/1"), authorization);
    completeTodo.request.method = "PATCH";
    const clearCompleted = withAuthorization(
      viewerRequest("/api/todos", { completed: { value: "true" } }),
      authorization,
    );
    clearCompleted.request.method = "DELETE";

    expect(await handler(addTodo)).toEqual({
      method: "POST",
      uri: "/api/todos",
      querystring: {},
      headers: { authorization: { value: authorization } },
      cookies: {},
    });
    expect(await handler(completeTodo)).toEqual({
      method: "PATCH",
      uri: "/api/todos/1",
      querystring: {},
      headers: { authorization: { value: authorization } },
      cookies: {},
    });
    expect(await handler(clearCompleted)).toEqual({
      method: "DELETE",
      uri: "/api/todos",
      querystring: { completed: { value: "true" } },
      headers: { authorization: { value: authorization } },
      cookies: {},
    });
  });

  it("answers a scheme other than Basic with 401, even with the right password", async () => {
    const response = await handler(withAuthorization(viewerRequest("/"), "Bearer bWU6b3JhbmdlLWNhdA=="));

    expect(response).toMatchObject({ statusCode: 401 });
  });

  it("accepts the scheme basic in lowercase, because the scheme ignores case", async () => {
    const request = await handler(withAuthorization(viewerRequest("/"), "basic bWU6b3JhbmdlLWNhdA=="));

    expect(request).toMatchObject({ uri: "/index.html" });
  });

  it("answers credentials that aren't valid base64 with 401", async () => {
    const response = await handler(withAuthorization(viewerRequest("/"), "Basic not*base64!"));

    expect(response).toMatchObject({ statusCode: 401 });
  });

  it("accepts a right password with non-ASCII characters, because the browser sends the credentials as UTF-8", async () => {
    const handlerWithNonAsciiPassword = loadHandler(true, storeWithPassword("café"));

    const request = await handlerWithNonAsciiPassword(
      withAuthorization(viewerRequest("/"), basicCredentials("me", "café")),
    );

    expect(request).toMatchObject({ uri: "/index.html" });
  });

  it("answers credentials that aren't valid UTF-8 with 401", async () => {
    // "bWU6Y2Fmww==" is base64 of the bytes of "me:caf" and then 0xC3, which starts a UTF-8 character but ends early.
    const handlerWithNonAsciiPassword = loadHandler(true, storeWithPassword("café"));

    const response = await handlerWithNonAsciiPassword(withAuthorization(viewerRequest("/"), "Basic bWU6Y2Fmww=="));

    expect(response).toMatchObject({ statusCode: 401 });
  });

  it("answers decoded credentials with no colon with 401, even when they hold the right password", async () => {
    const response = await handler(withAuthorization(viewerRequest("/"), "Basic b3JhbmdlLWNhdA=="));

    expect(response).toMatchObject({ statusCode: 401 });
  });

  it("accepts a password with a colon in it, because only the first colon ends the user name", async () => {
    const handlerWithColonPassword = loadHandler(true, storeWithPassword("orange:cat"));

    const request = await handlerWithColonPassword(
      withAuthorization(viewerRequest("/"), basicCredentials("me", "orange:cat")),
    );

    expect(request).toMatchObject({ uri: "/index.html" });
  });

  it("answers with 401 when the stored password is empty, even for an empty password", async () => {
    const handlerWithEmptyPassword = loadHandler(true, storeWithPassword(""));

    const response = await handlerWithEmptyPassword(withAuthorization(viewerRequest("/"), basicCredentials("me", "")));

    expect(response).toMatchObject({ statusCode: 401 });
  });

  it("answers with 401 when the read from the KeyValueStore fails", async () => {
    const handlerWithFailingStore = loadHandler(true, storeThatFails);

    const response = await handlerWithFailingStore(
      withAuthorization(viewerRequest("/"), basicCredentials("me", "orange-cat")),
    );

    expect(response).toMatchObject({ statusCode: 401 });
  });
});
