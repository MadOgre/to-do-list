import { expect, test } from "../fixtures.ts";

test.describe("The access token", () => {
  test("goes with each todos request as a Bearer token", async ({ page }) => {
    const authorizationHeaders: (string | undefined)[] = [];
    page.on("request", (request) => {
      if (new URL(request.url()).pathname.startsWith("/api/todos")) {
        authorizationHeaders.push(request.headers()["authorization"]);
      }
    });
    await page.goto("/");
    const input = page.getByLabel("Create a new todo");

    await input.fill("Buy milk");
    await input.press("Enter");

    await expect(page.getByRole("checkbox", { name: "Buy milk" })).toBeVisible();
    // The first list, the create, and the list again after the create.
    expect(authorizationHeaders).toEqual(["Bearer e2e-token", "Bearer e2e-token", "Bearer e2e-token"]);
  });
});
