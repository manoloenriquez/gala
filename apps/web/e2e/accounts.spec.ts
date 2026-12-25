import { expect, test } from "@playwright/test";
import { serviceClient, signIn } from "./helpers";

// Start from a known state even if a previous run was interrupted.
test.beforeEach(async () => {
  const db = serviceClient();
  const { data: users } = await db.from("profiles").select("id").eq("username", "bianca").single();
  const { data: post } = await db.from("posts").select("id").eq("title", "Bookshop coffee, no laptop").single();
  await db.from("post_saves").delete().eq("user_id", users!.id).eq("post_id", post!.id);
  await db.from("collections").delete().eq("owner_id", users!.id).like("title", "E2E list %");
});

test("sign in, save a post, organise it into a collection, then undo", async ({ page }) => {
  await signIn(page, "bianca@gala.test");
  await page.goto("/");
  const card = page.locator("article:visible").filter({ hasText: "Bookshop coffee, no laptop" });
  const save = card.getByRole("button", { name: /^Save/ });
  await save.click();
  await expect(card.getByRole("button", { name: /^Saved/ })).toBeVisible();

  await page.goto("/saved?tab=posts");
  await expect(page.locator("article:visible", { hasText: "Bookshop coffee, no laptop" })).toBeVisible();

  // Add to a new collection from the post page.
  await page.locator("article:visible").filter({ hasText: "Bookshop coffee" }).getByRole("link", { name: "Bookshop coffee, no laptop" }).click();
  await page.getByRole("button", { name: "Add to collection" }).click();
  const title = `E2E list ${Date.now()}`;
  await page.getByLabel("New collection name").fill(title);
  await page.getByRole("button", { name: "Create" }).click();
  await expect(page.getByRole("dialog").getByRole("button", { name: new RegExp(title) })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Close" }).click();

  await page.goto("/saved");
  await page.getByRole("link", { name: new RegExp(title) }).click();
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await expect(page.getByText(/Private collection · \d+ post/)).toBeVisible();
  await expect(page.locator("article:visible", { hasText: "Bookshop coffee" })).toBeVisible();

  // Clean up: delete the collection and unsave.
  await page.getByRole("button", { name: "Edit" }).click();
  await page.getByRole("button", { name: "Delete collection" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page).toHaveURL(/\/saved$/);
  await page.goto("/saved?tab=posts");
  const savedCard = page.locator("article:visible").filter({ hasText: "Bookshop coffee" });
  await savedCard.getByRole("button", { name: /^Saved/ }).click();
  await expect(savedCard.getByRole("button", { name: /^Save \(/ })).toBeVisible();
});

test("regular users get a 404 at /admin", async ({ page }) => {
  await signIn(page, "bianca@gala.test");
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "We couldn't find that" })).toBeVisible();
});
