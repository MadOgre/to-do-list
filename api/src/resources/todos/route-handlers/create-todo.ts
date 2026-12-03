import { randomUUIDv7 } from "node:crypto";

import { createTodoBodySchema } from "@to-do-list/common";

import { readJsonBody } from "../../../route-handler-tools/json-body.ts";
import { readOwnerId } from "../../../route-handler-tools/owner.ts";
import { json } from "../../../route-handler-tools/responses.ts";
import type { RouteHandler } from "../../../route-handler-tools/route-handler.ts";
import * as todosRepository from "../todos-repository.ts";

export const createTodo: RouteHandler = async (event) => {
  const check = readJsonBody(event, createTodoBodySchema);
  if (!check.ok) {
    return check.result;
  }

  // A version 7 UUID starts with its creation time, so the newest Todo sorts last in the table.
  const todoId = randomUUIDv7();
  const todo = await todosRepository.createTodo(readOwnerId(event), todoId, check.body.title);

  return {
    outcome: "created",
    message: `created todo ${todoId}`,
    response: json(201, todo),
  };
};
