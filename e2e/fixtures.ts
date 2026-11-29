import { type APIRequestContext, test as base } from "@playwright/test";

// The fields of the API's Todo that the set-up needs.
interface CreatedTodo {
  todo_id: string;
  version: number;
}

interface CreateTodoOptions {
  completed?: boolean;
}

// Creates one Todo through the API: Active, or Completed with { completed: true }.
export type CreateTodo = (title: string, options?: CreateTodoOptions) => Promise<void>;

interface TodoFixtures {
  createTodo: CreateTodo;
}

const deleteEveryTodo = async (request: APIRequestContext) => {
  const listResponse = await request.get("/api/todos", { failOnStatusCode: true });
  const todos = (await listResponse.json()) as CreatedTodo[];
  for (const todo of todos) {
    await request.delete(`/api/todos/${todo.todo_id}`, { failOnStatusCode: true });
  }
};

const makeCreateTodo =
  (request: APIRequestContext): CreateTodo =>
    async (title, { completed = false } = {}) => {
      const createResponse = await request.post("/api/todos", { data: { title }, failOnStatusCode: true });
      const todo = (await createResponse.json()) as CreatedTodo;
      if (completed) {
        await request.patch(`/api/todos/${todo.todo_id}`, {
          data: { completed: true, version: todo.version },
          failOnStatusCode: true,
        });
      }
    };

// Every test starts from an empty list, also a test that doesn't create a Todo, so the fixture is automatic.
export const test = base.extend<TodoFixtures>({
  createTodo: [
    async ({ request }, use) => {
      await deleteEveryTodo(request);
      await use(makeCreateTodo(request));
    },
    { auto: true },
  ],
});

export { expect } from "@playwright/test";
