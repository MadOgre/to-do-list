import { beforeEach, describe, expect, it } from "vitest";

import { makeTodosRepository } from "../../../src/resources/todos/make-todos-repository.ts";
import { makeTestTodosTable } from "../../fixtures/integration-database.ts";

// Every test gets an empty table, and checks what the Repository stored by reading it back with listTodos.
let repository: ReturnType<typeof makeTodosRepository>;

beforeEach(async () => {
  repository = makeTodosRepository(await makeTestTodosTable());
});

// Two version 7 UUIDs, the later one with the later time at its start, as the create route handler makes them.
const OLDER_ID = "019b1000-0000-7000-8000-000000000000";
const NEWER_ID = "019b2000-0000-7000-8000-000000000000";

describe("createTodo", () => {
  it("stores a new Active Todo at version 1", async () => {
    const todo = await repository.createTodo("ana", OLDER_ID, "Buy milk");

    expect(todo).toEqual({ todo_id: OLDER_ID, title: "Buy milk", completed: false, version: 1 });
    expect(await repository.listTodos("ana")).toEqual([todo]);
  });

  it("refuses to write over an existing Todo with the same ID", async () => {
    const original = await repository.createTodo("ana", OLDER_ID, "Buy milk");

    await expect(repository.createTodo("ana", OLDER_ID, "Something else")).rejects.toThrow(
      expect.objectContaining({ name: "ConditionalCheckFailedException" }),
    );
    expect(await repository.listTodos("ana")).toEqual([original]);
  });
});

describe("listTodos", () => {
  it("returns an empty list for an owner with no Todos", async () => {
    await repository.createTodo("ben", OLDER_ID, "Ben's Todo");

    expect(await repository.listTodos("ana")).toEqual([]);
  });

  it("returns only the owner's Todos, with no owner in them", async () => {
    const anasTodo = await repository.createTodo("ana", OLDER_ID, "Ana's Todo");
    const bensTodo = await repository.createTodo("ben", NEWER_ID, "Ben's Todo");

    expect(await repository.listTodos("ana")).toEqual([anasTodo]);
    expect(await repository.listTodos("ben")).toEqual([bensTodo]);
  });

  it("returns the newest Todo first", async () => {
    const older = await repository.createTodo("ana", OLDER_ID, "First");
    const newer = await repository.createTodo("ana", NEWER_ID, "Second");

    expect(await repository.listTodos("ana")).toEqual([newer, older]);
  });
});

describe("setTodoCompleted", () => {
  it("changes the Todo and adds 1 to its version", async () => {
    await repository.createTodo("ana", OLDER_ID, "Buy milk");

    const result = await repository.setTodoCompleted("ana", OLDER_ID, true, 1);

    const changed = { todo_id: OLDER_ID, title: "Buy milk", completed: true, version: 2 };
    expect(result).toEqual({ status: "updated", todo: changed });
    expect(await repository.listTodos("ana")).toEqual([changed]);
  });

  it("refuses a change from a stale version, and leaves the Todo as it is", async () => {
    await repository.createTodo("ana", OLDER_ID, "Buy milk");
    await repository.setTodoCompleted("ana", OLDER_ID, true, 1);

    const result = await repository.setTodoCompleted("ana", OLDER_ID, false, 1);

    expect(result).toEqual({ status: "version_conflict" });
    expect(await repository.listTodos("ana")).toEqual([{ todo_id: OLDER_ID, title: "Buy milk", completed: true, version: 2 }]);
  });

  it("answers not_found for a Todo that doesn't exist, and doesn't create it", async () => {
    const result = await repository.setTodoCompleted("ana", OLDER_ID, true, 1);

    expect(result).toEqual({ status: "not_found" });
    expect(await repository.listTodos("ana")).toEqual([]);
  });

  it("answers not_found for another owner's Todo, and leaves it as it is", async () => {
    const bensTodo = await repository.createTodo("ben", OLDER_ID, "Ben's Todo");

    const result = await repository.setTodoCompleted("ana", OLDER_ID, true, 1);

    expect(result).toEqual({ status: "not_found" });
    expect(await repository.listTodos("ben")).toEqual([bensTodo]);
  });
});

describe("deleteTodo", () => {
  it("deletes the Todo", async () => {
    await repository.createTodo("ana", OLDER_ID, "Buy milk");

    await repository.deleteTodo("ana", OLDER_ID);

    expect(await repository.listTodos("ana")).toEqual([]);
  });

  it("accepts a Todo that doesn't exist", async () => {
    await expect(repository.deleteTodo("ana", OLDER_ID)).resolves.toBeUndefined();
  });

  it("leaves another owner's Todo with the same ID", async () => {
    const bensTodo = await repository.createTodo("ben", OLDER_ID, "Ben's Todo");

    await repository.deleteTodo("ana", OLDER_ID);

    expect(await repository.listTodos("ben")).toEqual([bensTodo]);
  });
});

describe("clearCompletedTodos", () => {
  it("deletes only the owner's Completed Todos, and returns how many", async () => {
    const active = await repository.createTodo("ana", OLDER_ID, "Active");
    await repository.createTodo("ana", NEWER_ID, "Completed");
    await repository.setTodoCompleted("ana", NEWER_ID, true, 1);
    await repository.createTodo("ben", OLDER_ID, "Ben's Completed Todo");
    await repository.setTodoCompleted("ben", OLDER_ID, true, 1);

    const count = await repository.clearCompletedTodos("ana");

    expect(count).toBe(1);
    expect(await repository.listTodos("ana")).toEqual([active]);
    expect(await repository.listTodos("ben")).toHaveLength(1);
  });

  it("deletes more Completed Todos than one batch of 25 holds", async () => {
    const ids = Array.from({ length: 30 }, (_, index) => `todo-${String(index).padStart(2, "0")}`);
    await Promise.all(
      ids.map(async (id) => {
        await repository.createTodo("ana", id, "Completed");
        await repository.setTodoCompleted("ana", id, true, 1);
      }),
    );

    expect(await repository.clearCompletedTodos("ana")).toBe(30);
    expect(await repository.listTodos("ana")).toEqual([]);
  });
});
