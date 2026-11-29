import { expect, test } from "../fixtures.ts";

test.describe("Changes to a Todo that another tab changed or deleted first", () => {
  test("tells the user that another tab changed the Todo, and shows its latest state", async ({
    context,
    createTodo,
    page: tabA,
  }) => {
    await createTodo("Buy milk");
    const tabB = await context.newPage();
    await tabA.goto("/");
    await tabB.goto("/");
    const tabBCheck = tabB.getByRole("checkbox", { name: "Buy milk" });
    // Tab B has loaded "Buy milk" as Active before tab A changes it.
    await expect(tabBCheck).not.toBeChecked();
    const tabACheck = tabA.getByRole("checkbox", { name: "Buy milk" });
    await tabACheck.click();
    await expect(tabACheck).toBeChecked();

    await tabBCheck.click();

    await expect(tabB.getByRole("alert")).toHaveText(
      "This todo changed in another tab or window. The list now shows its latest state.",
    );
    await expect(tabBCheck).toBeChecked();
  });

  test("tells the user that another tab deleted the Todo, and takes it off the list", async ({
    context,
    createTodo,
    page: tabA,
  }) => {
    await createTodo("Buy milk");
    const tabB = await context.newPage();
    await tabA.goto("/");
    await tabB.goto("/");
    const tabBCheck = tabB.getByRole("checkbox", { name: "Buy milk" });
    // Tab B has loaded "Buy milk" before tab A deletes it.
    await expect(tabBCheck).toBeVisible();
    await tabA.getByRole("button", { name: "Delete “Buy milk”" }).click();
    const dialog = tabA.getByRole("dialog", { name: "Delete todo?" });
    await dialog.getByRole("button", { name: "Delete" }).click();
    await expect(tabA.getByRole("checkbox", { name: "Buy milk" })).toBeHidden();

    await tabBCheck.click();

    await expect(tabB.getByRole("alert")).toHaveText(
      "This todo no longer exists. The list now shows your current todos.",
    );
    await expect(tabBCheck).toBeHidden();
  });
});
