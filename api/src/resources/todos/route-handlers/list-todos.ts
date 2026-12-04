import { readOwnerId } from "../../../route-handler-tools/owner.ts";
import { json } from "../../../route-handler-tools/responses.ts";
import type { RouteHandler } from "../../../route-handler-tools/route-handler.ts";
import * as todosRepository from "../todos-repository.ts";

export const listTodos: RouteHandler = async (event) => {
  const todos = await todosRepository.listTodos(readOwnerId(event));

  return {
    outcome: "listed",
    message: `listed ${todos.length} todos`,
    response: json(200, todos),
  };
};
