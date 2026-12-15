import { readDatabase } from "../../database/database.ts";
import { makeTodosRepository } from "./make-todos-repository.ts";
import { todosTable } from "./todos-table.ts";

export type { SetTodoCompletedResult } from "./make-todos-repository.ts";

// The API's Repository. The module chooses the table and its client from DATABASE, or from TODOS_TABLE in the
// deployed Lambda. The route handlers import these functions, and their tests replace this file with vi.mock.
export const { clearCompletedTodos, createTodo, deleteTodo, listTodos, setTodoCompleted } = makeTodosRepository(
  todosTable(readDatabase(process.env), process.env),
);
