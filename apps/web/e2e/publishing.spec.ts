import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { serviceClient, signIn } from "./helpers";

const TITLE = `E2E latte post ${Date.now()}`;

test.afterAll(async () => {
  // Remove the test post (and its uploaded photos) so the demo feed stays clean.
  const db = serviceClient();
  const { data } = await db.from("posts").select("id, author_id, media:post_media(storage_path)").eq("title", TITLE);
  for (const p of data ?? []) {
    const paths = (p.media as { storage_path: string }[]).map((m) => m.storage_path);
    if (paths.length) await db.storage.from("post-media").remove(paths);
    await db.from("posts").delete().eq("id", p.id);
  }
});

test("author uploads → submits for review → moderator publishes → public can see it", async ({ browser }) => {
  const author = await browser.newPage();
  await signIn(author, "alex@gala.test", "/create");
  await author.getByLabel("Choose photos").setInputFiles(join(import.meta.dirname, "fixtures/photo.jpg"));
  await expect(author.getByText("Uploading…")).toHaveCount(0, { timeout: 30_000 });
  await expect(author.getByRole("img", { name: "Photo 1" })).toBeVisible();

  await author.getByLabel("Title").fill(TITLE);
  await author.getByLabel("Caption").fill("Silky matcha, not too sweet. Test post from the e2e suite.");
  await author.getByRole("button", { name: "Cafés" }).click();
  await author.getByRole("button", { name: "Work & study" }).click();
  await author.getByRole("textbox", { name: "Tags" }).fill("matcha ");
  await author.getByRole("combobox").fill("Kape");
  await author.getByRole("option").filter({ hasText: "Kape Lumen" }).click();
  await author.getByRole("button", { name: "Preview" }).click();
  await expect(author.getByRole("heading", { name: "Preview" })).toBeVisible();
  await author.getByRole("button", { name: "Submit for review" }).click();
  await expect(author.getByRole("heading", { name: "Submitted for review" })).toBeVisible();

  // Not public yet.
  const visitor = await browser.newPage();
  await visitor.goto(`/search?q=${encodeURIComponent(TITLE)}`);
  await expect(visitor.getByRole("heading", { name: "No matches yet" })).toBeVisible();

  // Moderator publishes from the queue.
  const moderator = await browser.newPage();
  await signIn(moderator, "mod@gala.test", "/admin");
  const row = moderator.getByRole("listitem").filter({ hasText: TITLE });
  await expect(row).toBeVisible();
  await row.getByRole("button", { name: "Publish" }).click();
  await expect(row).toHaveCount(0);
  await moderator.goto("/admin?tab=log");
  await expect(moderator.getByRole("cell", { name: "post published" }).first()).toBeVisible();

  await visitor.goto(`/search?q=${encodeURIComponent(TITLE)}`);
  await expect(visitor.locator("article:visible", { hasText: TITLE })).toBeVisible();
});
