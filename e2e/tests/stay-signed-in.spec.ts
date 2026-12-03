import type { Request } from "@playwright/test";

import { FAKE_COGNITO_DOMAIN } from "../fake-cognito.ts";
import { expect, test } from "../fixtures.ts";

const isCognitoRequest = (request: Request) => request.url().startsWith(FAKE_COGNITO_DOMAIN);

test.describe("Staying signed in", () => {
  test.describe("with an access token that expires in 30 minutes", () => {
    test.use({ accessTokenExpiresIn: 30 * 60 });

    test("shows the User's list after a reload, with no request to Cognito", async ({ createTodo, page }) => {
      const cognitoRequests: string[] = [];
      page.on("request", (request) => {
        if (isCognitoRequest(request)) {
          cognitoRequests.push(request.url());
        }
      });
      await createTodo("Buy milk");
      await page.goto("/");
      await expect(page.getByRole("checkbox", { name: "Buy milk" })).toBeVisible();

      await page.reload();

      await expect(page.getByRole("checkbox", { name: "Buy milk" })).toBeVisible();
      expect(cognitoRequests).toEqual([]);
    });

    test("shows the User's list in a new tab, with no request to Cognito", async ({ context, createTodo, page }) => {
      const cognitoRequests: string[] = [];
      context.on("request", (request) => {
        if (isCognitoRequest(request)) {
          cognitoRequests.push(request.url());
        }
      });
      await createTodo("Buy milk");
      await page.goto("/");
      await expect(page.getByRole("checkbox", { name: "Buy milk" })).toBeVisible();

      const newTab = await context.newPage();
      await newTab.goto("/");

      await expect(newTab.getByRole("checkbox", { name: "Buy milk" })).toBeVisible();
      expect(cognitoRequests).toEqual([]);
    });
  });

  test.describe("with an access token that expired an hour ago", () => {
    test.use({ accessTokenExpiresIn: -60 * 60 });

    test("renews the access token on a reload, then shows the User's list", async ({ createTodo, page }) => {
      const renewalRequests: string[] = [];
      await page.route(`${FAKE_COGNITO_DOMAIN}/oauth2/token`, async (route) => {
        renewalRequests.push(route.request().url());
        await route.fulfill({
          // The token request is a cross-origin fetch, so the browser reads the answer only with this header.
          headers: { "Access-Control-Allow-Origin": "*" },
          json: { access_token: "e2e-renewed-token", token_type: "Bearer", expires_in: 3600 },
        });
      });
      const visitedPaths: string[] = [];
      page.on("framenavigated", (frame) => visitedPaths.push(new URL(frame.url()).pathname));
      await createTodo("Buy milk");

      await page.goto("/");

      await expect(page.getByRole("checkbox", { name: "Buy milk" })).toBeVisible();
      expect(renewalRequests).toEqual([`${FAKE_COGNITO_DOMAIN}/oauth2/token`]);
      expect(visitedPaths).not.toContain("/sign-in");
    });
  });
});
