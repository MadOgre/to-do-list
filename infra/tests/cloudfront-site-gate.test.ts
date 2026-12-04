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

type ViewerRequestHandler = (event: ViewerRequestEvent) => ViewerRequest;

const functionSource = readFileSync(new URL("../modules/app/cloudfront-site-gate.js", import.meta.url), "utf8");

// A CloudFront Function can't use `export`, so the test runs the source as a script and takes `handler` from its globals.
const loadHandler = (): ViewerRequestHandler => {
  const sandbox: { handler?: ViewerRequestHandler } = {};
  vm.runInNewContext(functionSource, sandbox);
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
  const handler = loadHandler();

  it("sends the home path to index.html, so the Home Page loads", () => {
    const request = handler(viewerRequest("/"));

    expect(request).toMatchObject({ uri: "/index.html" });
  });

  it("sends an unknown page path to index.html, so the app shows its NotFound Page", () => {
    const request = handler(viewerRequest("/anything"));

    expect(request).toMatchObject({ uri: "/index.html" });
  });

  it("sends the home path to index.html again on a reload", () => {
    handler(viewerRequest("/"));
    const reloadRequest = handler(viewerRequest("/"));

    expect(reloadRequest).toMatchObject({ uri: "/index.html" });
  });

  it("sends /api with no slash to index.html, because only paths under /api/ go to the API", () => {
    const request = handler(viewerRequest("/api"));

    expect(request).toMatchObject({ uri: "/index.html" });
  });

  it("passes a missing file on unchanged, so the bucket answers 403 and not index.html", () => {
    const request = handler(viewerRequest("/assets/missing.js"));

    expect(request).toMatchObject({ uri: "/assets/missing.js" });
  });

  it("passes a page path with a dot on unchanged, because a dot looks like a file extension", () => {
    const request = handler(viewerRequest("/my.page"));

    expect(request).toMatchObject({ uri: "/my.page" });
  });

  it("sends a page path to index.html when only an earlier segment has a dot", () => {
    const request = handler(viewerRequest("/v1.2/anything"));

    expect(request).toMatchObject({ uri: "/index.html" });
  });

  it("passes a path under /api/ on unchanged, with its query string", () => {
    const request = handler(viewerRequest("/api/todos", { completed: { value: "true" } }));

    expect(request).toEqual({
      method: "GET",
      uri: "/api/todos",
      querystring: { completed: { value: "true" } },
      headers: {},
      cookies: {},
    });
  });
});
