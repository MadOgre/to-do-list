import { type APIRequestContext, test as base } from "@playwright/test";

import { FAKE_COGNITO_CLIENT_ID, FAKE_COGNITO_DOMAIN } from "./fake-cognito.ts";

// The fields of the API's Todo that the set-up needs.
interface CreatedTodo {
  todo_id: string;
  version: number;
}

interface CreateTodoOptions {
  completed?: boolean;
}

// Creates one Todo through the API: Active, or Completed with { completed: true }.
type CreateTodo = (title: string, options?: CreateTodoOptions) => Promise<void>;

interface TodoFixtures {
  createTodo: CreateTodo;
}

// The ID token's claims that the avatar shows. Cognito leaves out `name` when the Google account has none.
interface UserProfile {
  name?: string;
  email: string;
}

// Set them with `test.use`. A test of the Sign-in Page sets `signedIn: false`.
interface SignInOptions {
  // Whether the test starts with a stored User in localStorage.
  signedIn: boolean;
  // Seconds from the test's start until the stored User's access token expires. Negative: it expired that long ago.
  accessTokenExpiresIn: number;
  userProfile: UserProfile;
}

const ONE_DAY_IN_SECONDS = 24 * 60 * 60;

// The key under which oidc-client-ts stores the User: "oidc." + "user:<authority>:<client_id>". The front end's
// authority is the Cognito domain.
const STORED_USER_KEY = `oidc.user:${FAKE_COGNITO_DOMAIN}:${FAKE_COGNITO_CLIENT_ID}`;

// The same entry that oidc-client-ts writes after a real sign-in. The tokens are plain strings, not JWTs: in e2e mode
// the dev server acts as e2e-user whatever the token is.
const makeStoredUser = (accessTokenExpiresIn: number, userProfile: UserProfile) => ({
  access_token: "e2e-token",
  refresh_token: "e2e-refresh",
  id_token: "e2e-id",
  token_type: "Bearer",
  scope: "openid email profile",
  profile: { sub: "e2e-user", ...userProfile },
  // A Unix time in seconds.
  expires_at: Math.floor(Date.now() / 1000) + accessTokenExpiresIn,
});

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

export const test = base.extend<TodoFixtures & SignInOptions>({
  signedIn: [true, { option: true }],
  // Far in the future, so the front end never renews the token during a test.
  accessTokenExpiresIn: [ONE_DAY_IN_SECONDS, { option: true }],
  userProfile: [{ name: "E2E User", email: "e2e@example.com" }, { option: true }],
  // Each test's browser context starts with the stored User, so a reload or a new tab finds it, as after a real sign-in.
  storageState: async ({ accessTokenExpiresIn, baseURL, signedIn, userProfile }, use) => {
    if (!signedIn) {
      await use(undefined);
      return;
    }
    if (!baseURL) {
      throw new Error("The stored User needs the baseURL of playwright.config.ts");
    }
    const storedUser = { name: STORED_USER_KEY, value: JSON.stringify(makeStoredUser(accessTokenExpiresIn, userProfile)) };
    await use({ cookies: [], origins: [{ origin: baseURL, localStorage: [storedUser] }] });
  },
  // Every test starts from an empty list, also a test that doesn't create a Todo, so the fixture is automatic.
  createTodo: [
    async ({ request }, use) => {
      await deleteEveryTodo(request);
      await use(makeCreateTodo(request));
    },
    { auto: true },
  ],
});

export { expect } from "@playwright/test";
