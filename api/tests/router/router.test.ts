import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { makeLocalContext } from "../../dev/local-context.ts";
import { handler } from "../../src/index.ts";
import * as todosRepository from "../../src/resources/todos/todos-repository.ts";
import * as handlers from "../../src/router/handler-registry.ts";
import { routes } from "../../src/router/routes.ts";
import { makeEvent } from "../fixtures/events.ts";

vi.mock("../../src/resources/todos/todos-repository.ts", () => ({
  clearCompletedTodos: vi.fn(),
  createTodo: vi.fn(),
  deleteTodo: vi.fn(),
  listTodos: vi.fn(),
  setTodoCompleted: vi.fn(),
}));

const TODO = { todo_id: "first", title: "Buy milk", completed: true, version: 2 };

const send = (event: ReturnType<typeof makeEvent>) => handler(event, makeLocalContext("lambda-request"));

// The log lines that Lambda would send to CloudWatch: everything that the API writes to stdout and stderr.
let logLines: Record<string, unknown>[];

beforeEach(() => {
  logLines = [];
  const keepLine = (line: string | Uint8Array) => {
    logLines.push(JSON.parse(String(line)) as Record<string, unknown>);
    return true;
  };
  vi.spyOn(process.stdout, "write").mockImplementation(keepLine);
  vi.spyOn(process.stderr, "write").mockImplementation(keepLine);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the router", () => {
  it("returns the route handler's response, and logs one line that says how the request ended", async () => {
    vi.mocked(todosRepository.setTodoCompleted).mockResolvedValue({ status: "updated", todo: TODO });

    const response = await send(
      makeEvent({ routeKey: "PATCH /api/todos/{todo_id}", pathParameters: { todo_id: "first" }, body: '{"completed":true,"version":1}' }),
    );

    expect(response.statusCode).toBe(200);
    expect(JSON.parse(response.body ?? "")).toEqual(TODO);
    expect(logLines).toEqual([
      expect.objectContaining({
        level: "INFO",
        outcome: "updated",
        status: 200,
        route: "PATCH /api/todos/{todo_id}",
        resource_id: "first",
        correlation_id: "test-request",
        function_request_id: "lambda-request",
      }),
    ]);
  });

  it("logs a failed request as an error, and throws the error again so that API Gateway answers 500", async () => {
    vi.mocked(todosRepository.listTodos).mockRejectedValue(new Error("the table is gone"));

    await expect(send(makeEvent({ routeKey: "GET /api/todos" }))).rejects.toThrow("the table is gone");

    expect(logLines).toEqual([
      expect.objectContaining({
        level: "ERROR",
        outcome: "error",
        status: 500,
        route: "GET /api/todos",
        error: expect.objectContaining({ message: "the table is gone" }) as unknown,
      }),
    ]);
  });

  it("logs a request for an unknown route as an error", async () => {
    await expect(send(makeEvent({ routeKey: "GET /api/unknown" }))).rejects.toThrow("no handler for route GET /api/unknown");

    expect(logLines).toEqual([expect.objectContaining({ level: "ERROR", outcome: "error", route: "GET /api/unknown" })]);
  });

  it("leaves the ID of the request before out of the next log line", async () => {
    vi.mocked(todosRepository.listTodos).mockResolvedValue([]);
    await send(makeEvent({ routeKey: "DELETE /api/todos/{todo_id}", pathParameters: { todo_id: "first" } }));

    await send(makeEvent({ routeKey: "GET /api/todos" }));

    expect(logLines).toHaveLength(2);
    expect(logLines[0]).toHaveProperty("resource_id", "first");
    expect(logLines[1]).not.toHaveProperty("resource_id");
  });
});

describe("the handler registry", () => {
  it("holds exactly the route handlers that routes.json names", () => {
    const namesInRoutes = routes.map((route) => route.handler);

    expect(Object.keys(handlers).toSorted()).toEqual(namesInRoutes.toSorted());
  });
});
