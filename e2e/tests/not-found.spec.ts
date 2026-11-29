import { expect, test } from "../fixtures.ts";

test.describe("The NotFound Page", () => {
  test("shows \"Page not found\" for an unknown URL", async ({ page }) => {
    await page.goto("/no-such-page");

    await expect(page.getByRole("heading", { name: "Page not found" })).toHaveText("Page not found");
  });

  test("leads the user from an unknown URL back to the list", async ({ createTodo, page }) => {
    await createTodo("Buy milk");
    await page.goto("/no-such-page");

    await page.getByRole("link", { name: "Back to your todos" }).click();

    await expect(page).toHaveURL("/");
    await expect(page.getByRole("checkbox", { name: "Buy milk" })).toBeVisible();
  });
});
