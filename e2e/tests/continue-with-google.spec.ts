import type { BrowserContext, Page } from "@playwright/test";

import { FAKE_COGNITO_DOMAIN } from "../fake-cognito.ts";
import { expect, test } from "../fixtures.ts";

const toBase64Url = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

// The front end reads the User's profile from the ID token, and never checks its signature: Cognito's token request
// over HTTPS is what the front end trusts.
const ID_TOKEN = [
  toBase64Url({ alg: "RS256", typ: "JWT" }),
  toBase64Url({ sub: "e2e-user", name: "E2E User", email: "e2e@example.com" }),
  "signature",
].join(".");

// Clicks "Continue with Google" and catches the browser's trip to Cognito. Returns the state that the front end stored
// for this sign-in. Cognito would send the browser on to Google, and Google back to Cognito: the test skips both, and
// then opens the callback address itself, as Cognito's redirect would.
const startSignIn = async (page: Page) => {
  await page.route(`${FAKE_COGNITO_DOMAIN}/oauth2/authorize?*`, async (route) => {
    await route.fulfill({ contentType: "text/html", body: "Cognito" });
  });
  await page.getByRole("button", { name: "Continue with Google" }).click();
  // Waits until the tab shows Cognito's page, not only until it sends the request. A later page.goto in this tab that
  // starts while this navigation is still under way is cut off when this navigation ends.
  await page.waitForURL(`${FAKE_COGNITO_DOMAIN}/oauth2/authorize?*`);
  const storedState = new URL(page.url()).searchParams.get("state");
  if (!storedState) {
    throw new Error("The authorize request has no state");
  }
  return storedState;
};

// Answers the front end's token request with a successful sign-in, and returns the list of the requests.
const answerTokenRequest = async (page: Page, accessToken = "e2e-token") => {
  const tokenRequests: string[] = [];
  await page.route(`${FAKE_COGNITO_DOMAIN}/oauth2/token`, async (route) => {
    tokenRequests.push(route.request().url());
    await route.fulfill({
      // The token request is a cross-origin fetch, so the browser reads the answer only with this header.
      headers: { "Access-Control-Allow-Origin": "*" },
      json: {
        access_token: accessToken,
        id_token: ID_TOKEN,
        refresh_token: "e2e-refresh",
        token_type: "Bearer",
        expires_in: 3600,
      },
    });
  });
  return tokenRequests;
};

// Signs the person in from start to end in the given tab.
const signIn = async (page: Page) => {
  await answerTokenRequest(page);
  await page.goto("/sign-in");
  const storedState = await startSignIn(page);
  await page.goto(`/auth/callback?code=abc123&state=${storedState}`);
  await expect(page).toHaveURL("/");
};

// Signs the person in from start to end in a new tab of the same browser.
const signInInSecondTab = async (context: BrowserContext) => {
  await signIn(await context.newPage());
};

// The Sign-in Page shows "Could not sign you in. Try again." above the button.
const expectSignInError = async (page: Page) => {
  await expect(page).toHaveURL("/sign-in");
  const alert = page.getByRole("alert");
  await expect(alert).toHaveText("Could not sign you in. Try again.");
  const alertBox = await alert.boundingBox();
  const buttonBox = await page.getByRole("button", { name: "Continue with Google" }).boundingBox();
  expect(alertBox!.y).toBeLessThan(buttonBox!.y);
};

// With no stored User, the to-do screen sends the person to the Sign-in Page.
const expectNoStoredUser = async (page: Page) => {
  await page.goto("/");
  await expect(page).toHaveURL("/sign-in");
};

test.describe("Continue with Google", () => {
  // Each test starts with no stored User. A test of a signed-in person signs in through "Continue with Google" first.
  test.use({ signedIn: false });

  test("sends the browser straight to Cognito's Google sign-in, with PKCE and Google's account chooser", async ({ page }) => {
    const authorizeRequest = page.waitForRequest(`${FAKE_COGNITO_DOMAIN}/oauth2/authorize?*`);
    await page.route(`${FAKE_COGNITO_DOMAIN}/oauth2/authorize?*`, async (route) => {
      await route.fulfill({ contentType: "text/html", body: "Cognito" });
    });
    await page.goto("/sign-in");

    await page.getByRole("button", { name: "Continue with Google" }).click();

    const authorizeUrl = new URL((await authorizeRequest).url());
    expect(`${authorizeUrl.origin}${authorizeUrl.pathname}`).toBe("https://auth.e2e.invalid/oauth2/authorize");
    expect(authorizeUrl.searchParams.get("identity_provider")).toBe("Google");
    expect(authorizeUrl.searchParams.get("prompt")).toBe("select_account");
    expect(authorizeUrl.searchParams.get("response_type")).toBe("code");
    expect(authorizeUrl.searchParams.get("code_challenge")).toBeTruthy();
    expect(authorizeUrl.searchParams.get("code_challenge_method")).toBe("S256");
    expect(authorizeUrl.searchParams.get("redirect_uri")).toBe("http://localhost:9000/auth/callback");
  });

  test("signs the person in on the return from Cognito, and shows the User's list", async ({ createTodo, page }) => {
    await createTodo("Buy milk");
    await answerTokenRequest(page);
    await page.goto("/sign-in");
    const storedState = await startSignIn(page);

    await page.goto(`/auth/callback?code=abc123&state=${storedState}`);

    await expect(page).toHaveURL("/");
    await expect(page.getByRole("checkbox", { name: "Buy milk" })).toBeVisible();
  });

  test("shows the sign-in error on the Sign-in Page when the person cancels at Google", async ({ page }) => {
    await page.goto("/sign-in");
    const storedState = await startSignIn(page);

    await page.goto(`/auth/callback?error=access_denied&state=${storedState}`);

    await expectSignInError(page);
    await expectNoStoredUser(page);
  });

  test("shows the sign-in error when the token request fails", async ({ page }) => {
    await page.route(`${FAKE_COGNITO_DOMAIN}/oauth2/token`, async (route) => {
      await route.fulfill({
        status: 400,
        headers: { "Access-Control-Allow-Origin": "*" },
        json: { error: "invalid_grant" },
      });
    });
    await page.goto("/sign-in");
    const storedState = await startSignIn(page);

    await page.goto(`/auth/callback?code=abc123&state=${storedState}`);

    await expectSignInError(page);
    await expectNoStoredUser(page);
  });

  test("shows the sign-in error for a state that doesn't match, and sends no token request", async ({ page }) => {
    const tokenRequests = await answerTokenRequest(page);
    await page.goto("/sign-in");
    await startSignIn(page);

    await page.goto("/auth/callback?code=abc123&state=not-the-stored-one");

    await expectSignInError(page);
    expect(tokenRequests).toEqual([]);
  });

  test("starts a new sign-in on another click after the sign-in error", async ({ createTodo, page }) => {
    await createTodo("Buy milk");
    await answerTokenRequest(page);
    await page.goto("/sign-in");
    const canceledState = await startSignIn(page);
    await page.goto(`/auth/callback?error=access_denied&state=${canceledState}`);
    await expectSignInError(page);

    const newState = await startSignIn(page);
    await page.goto(`/auth/callback?code=abc123&state=${newState}`);

    await expect(page).toHaveURL("/");
    await expect(page.getByRole("checkbox", { name: "Buy milk" })).toBeVisible();
  });

  test("shows the sign-in error once: a reload of the Sign-in Page shows no text", async ({ page }) => {
    await page.goto("/sign-in");
    const storedState = await startSignIn(page);
    await page.goto(`/auth/callback?error=access_denied&state=${storedState}`);
    await expectSignInError(page);

    await page.reload();

    await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
    await expect(page.getByRole("alert")).toHaveCount(0);
  });

  test("sends a signed-in person on to the to-do screen from the callback with no sign-in in progress", async ({ createTodo, page }) => {
    await createTodo("Buy milk");
    await signIn(page);

    await page.goto("/auth/callback");

    await expect(page).toHaveURL("/");
    await expect(page.getByRole("checkbox", { name: "Buy milk" })).toBeVisible();
    await expect(page.getByRole("alert")).toHaveCount(0);
  });

  // The first tab starts a sign-in, and the person then signs in in a second tab. The first tab's sign-in is still in
  // progress for a signed-in person.
  test("keeps the stored User when the first tab's sign-in fails, and shows the to-do screen", async ({ context, createTodo, page }) => {
    await createTodo("Buy milk");
    await page.goto("/sign-in");
    const firstTabState = await startSignIn(page);
    await signInInSecondTab(context);

    await page.goto(`/auth/callback?error=access_denied&state=${firstTabState}`);

    await expect(page).toHaveURL("/");
    await expect(page.getByRole("checkbox", { name: "Buy milk" })).toBeVisible();
    await expect(page.getByRole("alert")).toHaveCount(0);
  });

  test("stores the new User when the first tab's sign-in succeeds, and shows the to-do screen", async ({ context, page }) => {
    await page.goto("/sign-in");
    const firstTabState = await startSignIn(page);
    await signInInSecondTab(context);
    await answerTokenRequest(page, "first-tab-token");
    const todosRequest = page.waitForRequest("/api/todos");

    await page.goto(`/auth/callback?code=abc123&state=${firstTabState}`);

    await expect(page).toHaveURL("/");
    await expect(page.getByRole("alert")).toHaveCount(0);
    expect((await todosRequest).headers().authorization).toBe("Bearer first-tab-token");
  });
});
