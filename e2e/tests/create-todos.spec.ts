import { expect, test } from "../fixtures.ts";

test.describe("Creating Todos", () => {
  test("creates a Todo at the top of the list", async ({ createTodo, page }) => {
    await createTodo("Buy milk");
    await page.goto("/");
    const input = page.getByLabel("Create a new todo");

    await input.fill("Walk the dog");
    await input.press("Enter");

    const checks = page.getByRole("checkbox");
    await expect(checks).toHaveCount(2);
    await expect(checks.nth(0)).toHaveAccessibleName("Walk the dog");
    await expect(checks.nth(1)).toHaveAccessibleName("Buy milk");
    await expect(page.getByRole("checkbox", { name: "Walk the dog" })).not.toBeChecked();
    await expect(input).toHaveValue("");
  });

  test("cuts off the spaces around a new Todo's title", async ({ page }) => {
    await page.goto("/");
    const input = page.getByLabel("Create a new todo");

    await input.fill("   Call mom   ");
    await input.press("Enter");

    await expect(page.getByRole("checkbox")).toHaveCount(1);
    // Playwright's text checks ignore the spaces at both ends, so compare the exact text.
    await expect(page.getByText("Call mom")).toHaveJSProperty("textContent", "Call mom");
  });

  test("creates nothing from a title of only spaces", async ({ page }) => {
    await page.goto("/");
    const input = page.getByLabel("Create a new todo");

    await input.fill("   ");
    await input.press("Enter");
    // The empty message shows before the Enter too, so a check right away would pass before a wrong create returns.
    // After the reload, the message shows only once the list has loaded again, with any Todo that the Enter created.
    await page.reload();

    await expect(page.getByText("Nothing to do. Add a todo above.")).toBeVisible();
  });

  test("creates a Todo with a title of 500 characters", async ({ page }) => {
    const longestTitle = "a".repeat(500);
    await page.goto("/");
    const input = page.getByLabel("Create a new todo");

    await input.fill(longestTitle);
    await input.press("Enter");

    await expect(page.getByRole("checkbox", { name: longestTitle })).toBeVisible();
  });

  test("refuses a title of 501 characters and keeps the typed text", async ({ page }) => {
    const tooLongTitle = "a".repeat(501);
    await page.goto("/");
    const input = page.getByLabel("Create a new todo");

    await input.fill(tooLongTitle);
    await input.press("Enter");

    await expect(page.getByRole("alert")).toHaveText("A todo's title must be 1 to 500 characters.");
    await expect(input).toHaveValue(tooLongTitle);
    await expect(page.getByText("Nothing to do. Add a todo above.")).toBeVisible();
  });
});
