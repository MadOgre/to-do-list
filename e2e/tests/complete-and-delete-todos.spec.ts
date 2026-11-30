import { expect, test } from "../fixtures.ts";

test.describe("Completing and deleting Todos", () => {
  test("marks a Todo Completed with the title struck through, also after a reload", async ({ createTodo, page }) => {
    await createTodo("Buy milk");
    await page.goto("/");
    const check = page.getByRole("checkbox", { name: "Buy milk" });

    await check.click();

    await expect(check).toBeChecked();
    await expect(page.getByText("Buy milk")).toHaveCSS("text-decoration-line", "line-through");

    await page.reload();

    await expect(check).toBeChecked();
    await expect(page.getByText("Buy milk")).toHaveCSS("text-decoration-line", "line-through");
  });

  test("makes a Completed Todo Active again with a second click", async ({ createTodo, page }) => {
    await createTodo("Buy milk", { completed: true });
    await page.goto("/");
    const check = page.getByRole("checkbox", { name: "Buy milk" });

    await check.click();

    await expect(check).not.toBeChecked();
    await expect(page.getByText("Buy milk")).not.toHaveCSS("text-decoration-line", "line-through");
  });

  test("deletes a Todo after the user confirms, also after a reload", async ({ createTodo, page }) => {
    await createTodo("Walk the dog");
    await createTodo("Buy milk");
    await page.goto("/");

    await page.getByRole("button", { name: "Delete “Buy milk”" }).click();

    const dialog = page.getByRole("dialog", { name: "Delete todo?" });
    await expect(dialog).toContainText("“Buy milk” will be deleted.");

    await dialog.getByRole("button", { name: "Delete" }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByRole("checkbox")).toHaveCount(1);
    await expect(page.getByRole("checkbox", { name: "Walk the dog" })).toBeVisible();

    await page.reload();

    await expect(page.getByRole("checkbox")).toHaveCount(1);
    await expect(page.getByRole("checkbox", { name: "Walk the dog" })).toBeVisible();
  });

  test("keeps a Todo when the user cancels the delete", async ({ createTodo, page }) => {
    await createTodo("Buy milk");
    await page.goto("/");

    await page.getByRole("button", { name: "Delete “Buy milk”" }).click();
    const dialog = page.getByRole("dialog", { name: "Delete todo?" });
    await dialog.getByRole("button", { name: "Cancel" }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByRole("checkbox", { name: "Buy milk" })).toBeVisible();
  });

  test("clears every Completed Todo and keeps the Active ones", async ({ createTodo, page }) => {
    await createTodo("Call mom");
    await createTodo("Walk the dog", { completed: true });
    await createTodo("Buy milk", { completed: true });
    await page.goto("/");

    await page.getByRole("button", { name: "Clear Completed" }).click();

    const dialog = page.getByRole("dialog", { name: "Delete completed todos?" });
    await expect(dialog).toContainText("2 completed todos will be deleted.");

    await dialog.getByRole("button", { name: "Delete" }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByRole("checkbox")).toHaveCount(1);
    await expect(page.getByRole("checkbox", { name: "Call mom" })).toBeVisible();
  });

  test("says \"1 completed todo\" when one Todo is Completed", async ({ createTodo, page }) => {
    await createTodo("Buy milk", { completed: true });
    await page.goto("/");

    await page.getByRole("button", { name: "Clear Completed" }).click();

    const dialog = page.getByRole("dialog", { name: "Delete completed todos?" });
    await expect(dialog).toContainText("1 completed todo will be deleted.");
  });

  test("opens no dialog when no Todo is Completed", async ({ createTodo, page }) => {
    await createTodo("Buy milk");
    await page.goto("/");
    const check = page.getByRole("checkbox", { name: "Buy milk" });
    await expect(check).toBeVisible();

    await page.getByRole("button", { name: "Clear Completed" }).click();

    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(check).toBeVisible();
  });
});
