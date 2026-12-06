import type { Page, Request } from "@playwright/test";

import { FAKE_COGNITO_DOMAIN } from "../fake-cognito.ts";
import { expect, test } from "../fixtures.ts";

const REVOKE_ENDPOINT = `${FAKE_COGNITO_DOMAIN}/oauth2/revoke`;
const LOGOUT_ENDPOINT = `${FAKE_COGNITO_DOMAIN}/logout?*`;

// The revoke request is a cross-origin fetch, so the browser reads an answer only with this header.
const CORS_HEADERS = { "Access-Control-Allow-Origin": "*" };

// Cognito answers a revoked refresh token with an empty 200.
const answerRevokeRequest = async (page: Page) => {
  await page.route(REVOKE_ENDPOINT, async (route) => {
    await route.fulfill({ headers: CORS_HEADERS, body: "" });
  });
};

// Catches the browser's trip to Cognito's /logout. Cognito would end its session and send the browser on to the
// logout_uri: the test opens that address itself (returnFromCognito).
const catchLogout = async (page: Page) => {
  const logoutRequest = page.waitForRequest(LOGOUT_ENDPOINT);
  await page.route(LOGOUT_ENDPOINT, async (route) => {
    await route.fulfill({ contentType: "text/html", body: "Cognito" });
  });
  return logoutRequest;
};

const returnFromCognito = async (page: Page, logoutRequest: Request) => {
  const logoutUri = new URL(logoutRequest.url()).searchParams.get("logout_uri");
  if (!logoutUri) {
    throw new Error("The logout request has no logout_uri");
  }
  // Waits until the tab shows Cognito's page, not only until it sends the request. A later page.goto in this tab that
  // starts while this navigation is still under way is cut off when this navigation ends.
  await page.waitForURL(LOGOUT_ENDPOINT);
  await page.goto(logoutUri);
};

// The Sign-in Page shows with no text above the button. A stored User would send the person on to `/` instead.
const expectSignInPageWithoutText = async (page: Page) => {
  await expect(page).toHaveURL("/sign-in");
  await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
};

// Cognito can't be reached: the revoke request gets no answer.
const failRevokeRequestWithNetworkError = async (page: Page) => {
  await page.route(REVOKE_ENDPOINT, async (route) => {
    await route.abort();
  });
};

// Cognito never answers the revoke request.
const holdRevokeRequest = async (page: Page) => {
  await page.route(REVOKE_ENDPOINT, () => {});
};

// Signs the person out from the to-do screen, and comes back from Cognito to the Sign-in Page.
const signOut = async (page: Page) => {
  await answerRevokeRequest(page);
  const logoutRequest = catchLogout(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Sign out" }).click();
  await returnFromCognito(page, await logoutRequest);
};

test.describe("Sign out", () => {
  test("revokes the refresh token, deletes the stored User and ends Cognito's session", async ({ page }) => {
    await answerRevokeRequest(page);
    const revokeRequest = page.waitForRequest(REVOKE_ENDPOINT);
    const logoutRequest = catchLogout(page);
    await page.goto("/");

    await page.getByRole("button", { name: "Sign out" }).click();

    expect((await revokeRequest).method()).toBe("POST");
    expect(new URLSearchParams((await revokeRequest).postData() ?? "").get("token")).toBe("e2e-refresh");
    const logoutUrl = new URL((await logoutRequest).url());
    expect(`${logoutUrl.origin}${logoutUrl.pathname}`).toBe("https://auth.e2e.invalid/logout");
    expect(logoutUrl.searchParams.get("client_id")).toBe("e2e-client");
    expect(logoutUrl.searchParams.get("logout_uri")).toBe("http://localhost:9000/sign-in");
    await returnFromCognito(page, await logoutRequest);
    await expectSignInPageWithoutText(page);
  });

  test("deletes the stored User and ends Cognito's session when the revoke request fails", async ({ page }) => {
    await failRevokeRequestWithNetworkError(page);
    const logoutRequest = catchLogout(page);
    await page.goto("/");

    await page.getByRole("button", { name: "Sign out" }).click();

    await returnFromCognito(page, await logoutRequest);
    await expectSignInPageWithoutText(page);
  });

  test("sends the person to the Sign-in Page when they open the to-do screen again", async ({ page }) => {
    await signOut(page);

    await page.goto("/");

    await expect(page).toHaveURL("/sign-in");
    await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
  });

  test("waits for a revoke request that hangs for at most 5 seconds", async ({ page }) => {
    await holdRevokeRequest(page);
    const logoutRequest = catchLogout(page);
    await page.goto("/");

    await page.getByRole("button", { name: "Sign out" }).click();
    const clickedAt = Date.now();

    await logoutRequest;
    // 5 seconds, and time for the browser to start the trip to Cognito.
    expect(Date.now() - clickedAt).toBeLessThan(6_500);
  });
});
