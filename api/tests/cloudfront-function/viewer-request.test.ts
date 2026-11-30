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

type ViewerRequestHandler = (event: ViewerRequestEvent) => Promise<ViewerRequest>;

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
// templatefile() writes a bool as "true" or "false".
const loadHandler = (basicAuthEnabled: boolean): ViewerRequestHandler => {
  const filledSource = renderTemplate(functionSource, { basic_auth_enabled: String(basicAuthEnabled) });
  const sandbox: { handler?: ViewerRequestHandler } = {};
  vm.runInNewContext(filledSource, sandbox);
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

describe("the CloudFront Function on the viewer request", () => {
  const handler = loadHandler(false);

  it("sends the home path to index.html, so the Home Page loads", async () => {
    const request = await handler(viewerRequest("/"));

    expect(request.uri).toBe("/index.html");
  });

  it("sends an unknown page path to index.html, so the app shows its NotFound Page", async () => {
    const request = await handler(viewerRequest("/anything"));

    expect(request.uri).toBe("/index.html");
  });

  it("sends the home path to index.html again on a reload", async () => {
    await handler(viewerRequest("/"));
    const reloadRequest = await handler(viewerRequest("/"));

    expect(reloadRequest.uri).toBe("/index.html");
  });

  it("sends /api with no slash to index.html, because only paths under /api/ go to the API", async () => {
    const request = await handler(viewerRequest("/api"));

    expect(request.uri).toBe("/index.html");
  });

  it("passes a missing file on unchanged, so the bucket answers 403 and not index.html", async () => {
    const request = await handler(viewerRequest("/assets/missing.js"));

    expect(request.uri).toBe("/assets/missing.js");
  });

  it("passes a page path with a dot on unchanged, because a dot looks like a file extension", async () => {
    const request = await handler(viewerRequest("/my.page"));

    expect(request.uri).toBe("/my.page");
  });

  it("sends a page path to index.html when only an earlier segment has a dot", async () => {
    const request = await handler(viewerRequest("/v1.2/anything"));

    expect(request.uri).toBe("/index.html");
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
    expect(result.uri).toBe("/index.html");
  });
});
