import { expect, test } from "@playwright/test";

test("phone layout: two-column feed and bottom tab bar", async ({ page }) => {
  await page.goto("/");
  const tabs = page.getByRole("navigation", { name: "Tabs" });
  await expect(tabs).toBeVisible();
  await expect(tabs.getByRole("link", { name: "Discover" })).toHaveAttribute("aria-current", "page");
  const columns = page.locator("div.grid.grid-cols-2:visible > div");
  await expect(columns).toHaveCount(2);
  await tabs.getByRole("link", { name: "Explore" }).click();
  await expect(page).toHaveURL(/\/search$/);
  // No horizontal page scroll at 390px.
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
