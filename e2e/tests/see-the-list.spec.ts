import { expect, test } from "../fixtures.ts";

test.describe("Seeing the list", () => {
  test("shows only the matching Todos for each filter, and presses the selected one", async ({ createTodo, page }) => {
    await createTodo("Buy milk");
    await createTodo("Walk the dog", { completed: true });
    await page.goto("/");
    const all = page.getByRole("button", { name: "All", exact: true });
    const active = page.getByRole("button", { name: "Active", exact: true });
    const completed = page.getByRole("button", { name: "Completed", exact: true });

    await active.click();

    await expect(active).toHaveAttribute("aria-pressed", "true");
    await expect(all).toHaveAttribute("aria-pressed", "false");
    await expect(completed).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByRole("checkbox")).toHaveCount(1);
    await expect(page.getByRole("checkbox", { name: "Buy milk" })).toBeVisible();

    await completed.click();

    await expect(completed).toHaveAttribute("aria-pressed", "true");
    await expect(all).toHaveAttribute("aria-pressed", "false");
    await expect(active).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByRole("checkbox")).toHaveCount(1);
    await expect(page.getByRole("checkbox", { name: "Walk the dog" })).toBeVisible();

    await all.click();

    await expect(all).toHaveAttribute("aria-pressed", "true");
    await expect(active).toHaveAttribute("aria-pressed", "false");
    await expect(completed).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByRole("checkbox", { name: "Buy milk" })).toBeVisible();
    await expect(page.getByRole("checkbox", { name: "Walk the dog" })).toBeVisible();
    await expect(page.getByRole("checkbox")).toHaveCount(2);
  });

  test("says there is nothing to do when the list is empty", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByText("Nothing to do. Add a todo above.")).toBeVisible();
    await expect(page.getByText("0 items left")).toBeVisible();
  });

  test("says there are no active todos when every Todo is Completed", async ({ createTodo, page }) => {
    await createTodo("Buy milk", { completed: true });
    await page.goto("/");
    await expect(page.getByRole("checkbox", { name: "Buy milk" })).toBeVisible();

    await page.getByRole("button", { name: "Active", exact: true }).click();

    await expect(page.getByText("No active todos.")).toBeVisible();
  });

  test("says there are no completed todos when every Todo is Active", async ({ createTodo, page }) => {
    await createTodo("Buy milk");
    await page.goto("/");
    await expect(page.getByRole("checkbox", { name: "Buy milk" })).toBeVisible();

    await page.getByRole("button", { name: "Completed", exact: true }).click();

    await expect(page.getByText("No completed todos.")).toBeVisible();
  });

  test("counts one Active Todo as \"1 item left\"", async ({ createTodo, page }) => {
    await createTodo("Buy milk");
    await createTodo("Walk the dog", { completed: true });
    await page.goto("/");

    await expect(page.getByText("1 item left")).toBeVisible();
  });

  test("counts two Active Todos as \"2 items left\"", async ({ createTodo, page }) => {
    await createTodo("Buy milk");
    await createTodo("Call mom");
    await createTodo("Walk the dog", { completed: true });
    await page.goto("/");

    await expect(page.getByText("2 items left")).toBeVisible();
  });

  test.describe("on a phone", () => {
    test.use({ viewport: { width: 375, height: 800 } });

    test("shows the filters in a card under the list, and they work there", async ({ createTodo, page }) => {
      await createTodo("Buy milk");
      await createTodo("Walk the dog", { completed: true });
      await page.goto("/");
      const footer = page.getByText("1 item left").locator("..");
      // getByRole skips hidden buttons, so this finds only the filters that show: the card's, as the footer shows none.
      const filterCard = page.getByRole("button", { name: "All", exact: true }).locator("..");

      await expect(footer.getByRole("button", { name: "Completed", exact: true })).toHaveCount(0);
      await expect(filterCard).toBeVisible();

      await filterCard.getByRole("button", { name: "Completed", exact: true }).click();

      await expect(page.getByRole("checkbox", { name: "Walk the dog" })).toBeVisible();
      await expect(page.getByRole("checkbox")).toHaveCount(1);
    });
  });

  test.describe("on a desktop", () => {
    test.use({ viewport: { width: 1280, height: 800 } });

    test("shows the filters in the footer and no filter card under the list", async ({ createTodo, page }) => {
      await createTodo("Buy milk");
      await page.goto("/");
      const footer = page.getByText("1 item left").locator("..");
      // getByRole skips hidden buttons, so each row of filters that shows counts once.
      const filterRows = page.getByRole("button", { name: "Active", exact: true }).locator("..");

      await expect(footer.getByRole("button", { name: "Active", exact: true })).toBeVisible();
      await expect(filterRows).toHaveCount(1);
    });
  });
});
