import { readFileSync } from "node:fs";
import vm from "node:vm";
import { describe, expect, it } from "vitest";

interface ViewerResponse {
  statusCode: number;
  statusDescription: string;
  headers: Record<string, { value: string }>;
  cookies: Record<string, { value: string }>;
}

interface ViewerResponseEvent {
  version: "1.0";
  context: { eventType: "viewer-response" };
  viewer: { ip: string };
  request: { method: string; uri: string; querystring: object; headers: object; cookies: object };
  response: ViewerResponse;
}

type ViewerResponseHandler = (event: ViewerResponseEvent) => ViewerResponse;

const functionSource = readFileSync(new URL("../modules/app/cloudfront-noindex.js", import.meta.url), "utf8");

// A CloudFront Function can't use `export`, so the test runs the source as a script and takes `handler` from its globals.
const loadHandler = (): ViewerResponseHandler => {
  const sandbox: { handler?: ViewerResponseHandler } = {};
  vm.runInNewContext(functionSource, sandbox);
  if (sandbox.handler === undefined) {
    throw new Error("The function's source defines no handler");
  }
  return sandbox.handler;
};

describe("Staging's CloudFront Function on the viewer response", () => {
  const handler = loadHandler();

  it("adds x-robots-tag: noindex to a page, and keeps its status and its headers", () => {
    const event: ViewerResponseEvent = {
      version: "1.0",
      context: { eventType: "viewer-response" },
      viewer: { ip: "198.51.100.7" },
      request: { method: "GET", uri: "/index.html", querystring: {}, headers: {}, cookies: {} },
      response: {
        statusCode: 200,
        statusDescription: "OK",
        headers: { "content-type": { value: "text/html" } },
        cookies: {},
      },
    };

    const response = handler(event);

    expect(response).toEqual({
      statusCode: 200,
      statusDescription: "OK",
      headers: { "content-type": { value: "text/html" }, "x-robots-tag": { value: "noindex" } },
      cookies: {},
    });
  });
});
