import { expect, test } from "../fixtures.ts";

test.describe("Failed changes and loads", () => {
  test("tells the user when a server error stops a change, and keeps the Todo Active", async ({ createTodo, page }) => {
    await createTodo("Buy milk");
    // Only the change request to the Todo answers 500. The list still loads from the real API.
    await page.route("**/api/todos/*", (route) => route.fulfill({ status: 500 }));
    await page.goto("/");
    const check = page.getByRole("checkbox", { name: "Buy milk" });

    await check.click();

    await expect(page.getByRole("alert")).toHaveText("Could not save your change.");
    await expect(check).not.toBeChecked();
  });

  test("tells the user when a network failure stops a create, and keeps the typed text", async ({ page }) => {
    // Only the create request fails, with no response. The list still loads from the real API.
    await page.route("**/api/todos", async (route) => {
      if (route.request().method() === "POST") {
        await route.abort();
      } else {
        await route.continue();
      }
    });
    await page.goto("/");
    const input = page.getByLabel("Create a new todo");

    await input.fill("Walk the dog");
    await input.press("Enter");

    await expect(page.getByRole("alert")).toHaveText("Could not save your change.");
    await expect(input).toHaveValue("Walk the dog");
  });

  test("tells the user when the list fails to load", async ({ page }) => {
    await page.route("**/api/todos", (route) => route.fulfill({ status: 500 }));

    await page.goto("/");

    // The list query tries 3 more times, 1, 2 and 4 seconds apart, before the page shows the error.
    await expect(page.getByRole("alert")).toHaveText("Could not load your todos.", { timeout: 15_000 });
  });
});
