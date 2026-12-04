import type { Page } from "@playwright/test";

import { FAKE_COGNITO_DOMAIN } from "../fake-cognito.ts";
import { expect, test } from "../fixtures.ts";

// Cognito's answer when the refresh token has expired.
const answerRenewalWithExpiredRefreshToken = async (page: Page) => {
  await page.route(`${FAKE_COGNITO_DOMAIN}/oauth2/token`, async (route) => {
    await route.fulfill({
      status: 400,
      // The token request is a cross-origin fetch, so the browser reads the answer only with this header.
      headers: { "Access-Control-Allow-Origin": "*" },
      json: { error: "invalid_grant" },
    });
  });
};

test.describe("A failed automatic renewal", () => {
  // The library renews the access token 60 seconds before it expires, so this one renews a second after the start.
  test.use({ accessTokenExpiresIn: 61 });

  test("ends the session while the person is on the to-do screen", async ({ page }) => {
    await answerRenewalWithExpiredRefreshToken(page);

    await page.goto("/");

    await expect(page).toHaveURL("/sign-in");
    await expect(page.getByRole("alert")).toHaveText("Your session ended. Sign in again.");
  });

  test("ends the session while the person is on the NotFound Page", async ({ page }) => {
    await answerRenewalWithExpiredRefreshToken(page);

    await page.goto("/no-such-page");

    await expect(page).toHaveURL("/sign-in");
    await expect(page.getByRole("alert")).toHaveText("Your session ended. Sign in again.");
  });
});
