import type { Page } from "@playwright/test";

import { FAKE_COGNITO_DOMAIN } from "../fake-cognito.ts";
import { expect, test } from "../fixtures.ts";

const TOKEN_ENDPOINT = `${FAKE_COGNITO_DOMAIN}/oauth2/token`;

// The token request is a cross-origin fetch, so the browser reads an answer only with this header.
const CORS_HEADERS = { "Access-Control-Allow-Origin": "*" };

// Cognito's answer when the refresh token has expired.
const answerRenewalWithExpiredRefreshToken = async (page: Page) => {
  await page.route(TOKEN_ENDPOINT, async (route) => {
    await route.fulfill({ status: 400, headers: CORS_HEADERS, json: { error: "invalid_grant" } });
  });
};

// Cognito can't be reached: the renewal request gets no answer.
const failRenewalWithNetworkError = async (page: Page) => {
  await page.route(TOKEN_ENDPOINT, async (route) => {
    await route.abort();
  });
};

// A deleted stored User can't be renewed: even with Cognito answering again, the to-do screen sends the person to
// the Sign-in Page.
const expectNoStoredUser = async (page: Page) => {
  await page.unrouteAll();
  await page.route(TOKEN_ENDPOINT, async (route) => {
    await route.fulfill({
      headers: CORS_HEADERS,
      json: { access_token: "e2e-renewed-token", token_type: "Bearer", expires_in: 3600 },
    });
  });
  await page.goto("/");
  await expect(page).toHaveURL("/sign-in");
};

test.describe("A failed renewal", () => {
  test.use({ accessTokenExpiresIn: -60 });

  test("ends the session when the refresh token has expired", async ({ page }) => {
    await answerRenewalWithExpiredRefreshToken(page);

    await page.goto("/");

    await expect(page).toHaveURL("/sign-in");
    await expect(page.getByRole("alert")).toHaveText("Your session ended. Sign in again.");
    await page.reload();
    await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
    await expect(page.getByRole("alert")).toHaveCount(0);
    await expectNoStoredUser(page);
  });

  test("ends the session on the Privacy Policy Page, and the person stays there", async ({ page }) => {
    await answerRenewalWithExpiredRefreshToken(page);

    await page.goto("/privacy");

    const backLink = page.getByRole("link", { name: "Back to sign in" });
    await expect(backLink).toBeVisible();
    await expect(page).toHaveURL("/privacy");
    await expect(page.getByRole("alert")).toHaveCount(0);
    await expectNoStoredUser(page);
  });

  test("ends the session when Cognito can't be reached", async ({ page }) => {
    await failRenewalWithNetworkError(page);

    await page.goto("/");

    await expect(page).toHaveURL("/sign-in");
    await expect(page.getByRole("alert")).toHaveText("Your session ended. Sign in again.");
    await expectNoStoredUser(page);
  });
});
