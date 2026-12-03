import type { Page } from "@playwright/test";

import { expect, test } from "../fixtures.ts";

// A deleted stored User can't open the to-do screen: with the API answering again, the person still goes to the
// Sign-in Page.
const expectNoStoredUser = async (page: Page) => {
  await page.unrouteAll();
  await page.goto("/");
  await expect(page).toHaveURL("/sign-in");
};

test.describe("A 401 from the API", () => {
  test("ends the session when the list loads", async ({ page }) => {
    await page.route("**/api/todos", (route) => route.fulfill({ status: 401, json: { message: "Unauthorized" } }));

    await page.goto("/");

    await expect(page).toHaveURL("/sign-in");
    await expect(page.getByRole("alert")).toHaveText("Your session ended. Sign in again.");
    await expectNoStoredUser(page);
  });

  test("ends the session when a change gets a 401, with no pop-up message", async ({ page }) => {
    // Only the create request answers 401. The list still loads from the real API.
    await page.route("**/api/todos", async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({ status: 401, json: { message: "Unauthorized" } });
      } else {
        await route.continue();
      }
    });
    await page.goto("/");
    const input = page.getByLabel("Create a new todo");

    await input.fill("Call mom");
    await input.press("Enter");

    await expect(page).toHaveURL("/sign-in");
    await expect(page.getByRole("alert")).toHaveText("Your session ended. Sign in again.");
    await expect(page.getByText("Could not save your change.")).toHaveCount(0);
    await expectNoStoredUser(page);
  });
});
