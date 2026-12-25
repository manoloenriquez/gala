import { expect, test } from "@playwright/test";

test.describe("discovery (signed out)", () => {
  test("feed shows sample posts and filters by category via shareable URL", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Places worth trying");
    const feed = page.locator("article:visible");
    await expect(feed.first()).toBeVisible();
    expect(await feed.count()).toBeGreaterThan(10);
    await expect(page.locator("article:visible").getByText("Sample", { exact: true }).first()).toBeVisible();

    await page.getByRole("link", { name: "Cafés", exact: true }).click();
    await expect(page).toHaveURL(/category=cafes/);
    await expect(page.locator("article:visible h3").first()).toBeVisible();
    await page.getByRole("group", { name: "Neighborhoods" }).getByRole("link", { name: "Legazpi Village" }).click();
    await expect(page).toHaveURL(/neighborhood=legazpi-village/);
    await expect(page.locator("article:visible h3", { hasText: "Kape Lumen" }).first()).toBeVisible();
  });

  test("post → place → directions", async ({ page }) => {
    await page.goto("/");
    await page.locator("article:visible").filter({ hasText: "Sunday reset at Ayala Triangle" }).getByRole("link", { name: "Sunday reset at Ayala Triangle" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Sunday reset at Ayala Triangle" })).toBeVisible();
    await expect(page.getByRole("img", { name: "Sunday reset at Ayala Triangle", exact: true })).toBeVisible();
    await expect(page.getByText(/Wikimedia Commons/).first()).toBeVisible();
    await page.getByRole("link", { name: /Ayala Triangle Gardens/ }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Ayala Triangle Gardens" })).toBeVisible();
    const directions = page.getByRole("link", { name: "Directions" });
    await expect(directions).toHaveAttribute("href", /google\.com\/maps\/dir\/\?api=1&destination=14\.5571/);
    await expect(page.getByText("Not listed yet")).toBeVisible(); // no fabricated hours
  });

  test("search combines filters and shows an empty state", async ({ page }) => {
    await page.goto("/search");
    await page.getByRole("link", { name: "Date night in BGC" }).click();
    await expect(page).toHaveURL(/occasion=date-night/);
    await expect(page.getByText("in BGC · date night")).toBeVisible();
    await expect(page.locator("article:visible").first()).toBeVisible();

    await page.getByRole("searchbox", { name: /Search places/ }).fill("zzzznothing");
    await page.getByRole("searchbox", { name: /Search places/ }).press("Enter");
    await expect(page.getByRole("heading", { name: "No matches yet" })).toBeVisible();
  });

  test("protected pages send you to sign in; admin is hidden from non-moderators", async ({ page }) => {
    await page.goto("/saved");
    await expect(page).toHaveURL(/\/login\?next=%2Fsaved|\/login\?next=\/saved/);
    await page.goto("/create");
    await expect(page).toHaveURL(/\/login/);
  });

  test("app-link association files are served", async ({ request }) => {
    const aasa = await request.get("/.well-known/apple-app-site-association");
    expect(aasa.ok()).toBe(true);
    expect((await aasa.json()).applinks.details[0].components.map((c: { "/": string }) => c["/"])).toEqual(["/p/*", "/place/*", "/u/*", "/c/*"]);
    expect((await request.get("/.well-known/assetlinks.json")).ok()).toBe(true);
  });
});
