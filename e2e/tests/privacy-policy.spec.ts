import { expect, test } from "../fixtures.ts";

const expectShortPolicy = async (page: import("@playwright/test").Page) => {
  await expect(page).toHaveURL("/privacy");
  await expect(page.getByRole("heading", { name: "Privacy Policy", level: 2 })).toBeVisible();
  await expect(page.getByText("Last updated: December 3, 2026")).toBeVisible();
  await expect(page.getByText("TODO is a small personal project. It keeps only what it needs to show you your own to-do list.")).toBeVisible();
  for (const heading of [
    "What I store",
    "Where it is stored",
    "What I don't do",
    "Your browser",
    "Deleting your data",
    "Changes",
  ]) {
    await expect(page.getByRole("heading", { name: heading, level: 3 })).toBeVisible();
  }
  for (const heading of ["Who I am", "Why I may use your data", "Transfers outside the EU", "How long I keep it", "Your rights"]) {
    await expect(page.getByRole("heading", { name: heading })).toHaveCount(0);
  }
  for (const text of [
    "Your name and email address, which Google sends when you sign in.",
    "A user ID that the sign-in service creates for you.",
    "The to-dos that you create.",
    "A technical log of each request: which action ran and whether it worked. The log keeps no to-do text, and it is deleted after 14 days.",
    "Emails that you send to admin@todos.msemko.com. A copy goes to my inbox, and the stored original is deleted after 30 days.",
    "Amazon Web Services stores the data in the United States. Amazon Cognito handles the sign-in. Google confirms who you are, and I never see your Google password.",
    "No ads, no analytics and no tracking. I don't sell or share your data with anyone.",
    "Your browser keeps your sign-in and your light or dark theme. Nothing else.",
    "Email admin@todos.msemko.com, and I will delete your account and your to-dos.",
    "If this policy changes, this page shows the new date.",
  ]) {
    await expect(page.getByText(text, { exact: true })).toBeVisible();
  }
  const contactLinks = page.getByRole("link", { name: "admin@todos.msemko.com" });
  await expect(contactLinks).toHaveCount(2);
  for (const link of await contactLinks.all()) {
    await expect(link).toHaveAttribute("href", "mailto:admin@todos.msemko.com");
  }
};

test.describe("The Privacy Policy Page", () => {
  test.describe("when the person isn't signed in", () => {
    test.use({ signedIn: false });

    test("shows the short policy, with no sign-in", async ({ page }) => {
      await page.goto("/privacy");

      await expectShortPolicy(page);
    });

    test("opens from the Sign-in Page's footer link", async ({ page }) => {
      await page.goto("/sign-in");

      await expect(page.getByText("Read our Privacy Policy.", { exact: true })).toBeVisible();
      await expect(page.getByText("Terms")).toHaveCount(0);

      await page.getByRole("link", { name: "Privacy Policy" }).click();

      await expect(page).toHaveURL("/privacy");
    });

    test("links back to the Sign-in Page", async ({ page }) => {
      await page.goto("/privacy");

      await page.getByRole("link", { name: "Back to sign in" }).click();

      await expect(page).toHaveURL("/sign-in");
    });
  });

  test.describe("when the person is signed in", () => {
    test("shows the short policy", async ({ page }) => {
      await page.goto("/privacy");

      await expectShortPolicy(page);
    });

    test("links back to the to-do screen", async ({ page }) => {
      await page.goto("/privacy");

      await page.getByRole("link", { name: "Back to todos" }).click();

      await expect(page).toHaveURL("/");
      await expect(page.getByLabel("Create a new todo")).toBeVisible();
    });
  });
});
