import { expect, test } from "../fixtures.ts";

test.describe("The Sign-in Page", () => {
  test.describe("when the person isn't signed in", () => {
    test.use({ signedIn: false });

    test("guards the to-do screen, and loads no Todos", async ({ page }) => {
      const todosRequests: string[] = [];
      page.on("request", (request) => {
        if (new URL(request.url()).pathname.startsWith("/api/todos")) {
          todosRequests.push(request.url());
        }
      });

      await page.goto("/");

      await expect(page).toHaveURL("/sign-in");
      await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Continue with Google" })).toBeVisible();
      expect(todosRequests).toEqual([]);
    });

    test("shows the NotFound Page for an unknown address, with no sign-in", async ({ page }) => {
      await page.goto("/nothing-here");

      await expect(page).toHaveURL("/nothing-here");
      await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    });

    // The Text and Card colors of DESIGN.md's theme table, in the rgb() form that the browser reports.
    const themes = [
      { colorScheme: "light", text: "rgb(72, 75, 106)", card: "rgb(255, 255, 255)" },
      { colorScheme: "dark", text: "rgb(228, 229, 241)", card: "rgb(37, 39, 60)" },
    ] as const;

    for (const { colorScheme, text, card } of themes) {
      test.describe(`in the ${colorScheme} theme`, () => {
        test.use({ colorScheme });

        test("keeps the Google button's text and background on hover", async ({ page }) => {
          await page.goto("/sign-in");
          const googleButton = page.getByRole("button", { name: "Continue with Google" });
          await expect(googleButton).toHaveCSS("color", text);
          await expect(googleButton).toHaveCSS("background-color", card);

          await googleButton.hover();

          await expect(googleButton).toHaveCSS("color", text);
          await expect(googleButton).toHaveCSS("background-color", card);
        });

        test.describe("on a phone", () => {
          test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

          test("keeps the Google button's text and background while it's pressed", async ({ page }) => {
            await page.goto("/sign-in");
            const googleButton = page.getByRole("button", { name: "Continue with Google" });
            await expect(googleButton).toHaveCSS("color", text);
            await expect(googleButton).toHaveCSS("background-color", card);

            // On a phone, the hover styles apply while the button is pressed.
            await googleButton.hover();
            await page.mouse.down();

            await expect(googleButton).toHaveCSS("color", text);
            await expect(googleButton).toHaveCSS("background-color", card);
          });
        });
      });
    }
  });

  test.describe("when the person is signed in", () => {
    test("sends the person on to the to-do screen", async ({ page }) => {
      await page.goto("/sign-in");

      await expect(page).toHaveURL("/");
      await expect(page.getByLabel("Create a new todo")).toBeVisible();
    });

    test("shows a new User an empty list", async ({ page }) => {
      await page.goto("/");

      await expect(page.getByText("Nothing to do. Add a todo above.")).toBeVisible();
    });
  });
});
