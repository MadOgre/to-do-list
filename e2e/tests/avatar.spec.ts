import type { Page } from "@playwright/test";

import { expect, test } from "../fixtures.ts";

// Hovers the avatar and returns its tooltip.
const hoverAvatar = async (page: Page, accessibleName: string) => {
  await page.getByRole("img", { name: accessibleName }).hover();
  return page.getByRole("tooltip");
};

test.describe("The avatar", () => {
  test.describe("with a name in the token", () => {
    test.use({ userProfile: { name: "Ana Lima", email: "ana@example.com" } });

    test("shows the first letter of the name, and the name and the email in its tooltip", async ({ page }) => {
      await page.goto("/");

      const avatar = page.getByRole("img", { name: "Signed in as Ana Lima" });
      await expect(avatar).toHaveText("A");
      const tooltip = await hoverAvatar(page, "Signed in as Ana Lima");
      await expect(tooltip).toHaveText("Ana Lima · ana@example.com");
    });
  });

  test.describe("with a lowercase name in the token", () => {
    test.use({ userProfile: { name: "bob stone", email: "bob@example.com" } });

    test("shows the first letter in uppercase, and the name as it is in its tooltip", async ({ page }) => {
      await page.goto("/");

      const avatar = page.getByRole("img", { name: "Signed in as bob stone" });
      await expect(avatar).toHaveText("B");
      const tooltip = await hoverAvatar(page, "Signed in as bob stone");
      await expect(tooltip).toHaveText("bob stone · bob@example.com");
    });
  });

  test.describe("with no name in the token", () => {
    test.use({ userProfile: { email: "cara@example.com" } });

    test("shows the first letter of the email, and only the email in its tooltip", async ({ page }) => {
      await page.goto("/");

      const avatar = page.getByRole("img", { name: "Signed in as cara@example.com" });
      await expect(avatar).toHaveText("C");
      const tooltip = await hoverAvatar(page, "Signed in as cara@example.com");
      await expect(tooltip).toHaveText("cara@example.com");
    });
  });

  test.describe("with a name of only spaces in the token", () => {
    test.use({ userProfile: { name: "   ", email: "dan@example.com" } });

    test("treats the name as no name", async ({ page }) => {
      await page.goto("/");

      const avatar = page.getByRole("img", { name: "Signed in as dan@example.com" });
      await expect(avatar).toHaveText("D");
      const tooltip = await hoverAvatar(page, "Signed in as dan@example.com");
      await expect(tooltip).toHaveText("dan@example.com");
    });
  });

  test.describe("with a name that starts with an emoji", () => {
    test.use({ userProfile: { name: "🙂 Eve", email: "eve@example.com" } });

    test("shows the emoji as it is", async ({ page }) => {
      await page.goto("/");

      await expect(page.getByRole("img", { name: "Signed in as 🙂 Eve" })).toHaveText("🙂");
    });
  });

  // A person reads each of these first characters as one character, but each one is several Unicode code points.
  const firstCharactersOfSeveralCodePoints = [
    { kind: "a flag", name: "🇺🇦 Fay", shown: "🇺🇦" },
    { kind: "an emoji with a skin tone", name: "👍🏽 Gus", shown: "👍🏽" },
    { kind: "a family emoji", name: "\u{1F468}‍\u{1F469}‍\u{1F467} Hal", shown: "\u{1F468}‍\u{1F469}‍\u{1F467}" },
    { kind: "a letter and a combining accent", name: "élise", shown: "É" },
  ];
  for (const { kind, name, shown } of firstCharactersOfSeveralCodePoints) {
    test.describe(`with a name that starts with ${kind}`, () => {
      test.use({ userProfile: { name, email: "several@example.com" } });

      test("shows the whole first character", async ({ page }) => {
        await page.goto("/");

        await expect(page.getByRole("img", { name: `Signed in as ${name}` })).toHaveText(shown);
      });
    });
  }
});
