import { expect, test } from "../fixtures.ts";

test.describe("The theme", () => {
  test.describe("when the OS's color scheme is dark", () => {
    test.use({ colorScheme: "dark" });

    test("starts dark", async ({ page }) => {
      await page.goto("/");

      await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible();
    });
  });

  test.describe("when the OS's color scheme is light", () => {
    test.use({ colorScheme: "light" });

    test("keeps the dark theme that the user chose after a reload", async ({ page }) => {
      await page.goto("/");
      // The page has no role or label for its theme, so the check reads the attribute that Mantine sets on <html>.
      const pageTheme = page.locator("html");
      await expect(pageTheme).toHaveAttribute("data-mantine-color-scheme", "light");

      await page.getByRole("button", { name: "Switch to dark theme" }).click();

      await expect(pageTheme).toHaveAttribute("data-mantine-color-scheme", "dark");
      await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible();

      await page.reload();

      await expect(pageTheme).toHaveAttribute("data-mantine-color-scheme", "dark");
      await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible();
    });
  });
});
