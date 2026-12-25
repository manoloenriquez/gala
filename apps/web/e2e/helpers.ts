import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

const root = join(import.meta.dirname, "..", "..", "..");
export function serviceClient() {
  const out = execFileSync(join(root, "node_modules/.bin/supabase"), ["status", "-o", "env"], { cwd: root, encoding: "utf8" });
  const env = Object.fromEntries(out.split("\n").map((l) => l.match(/^([A-Z_]+)="?(.*?)"?$/)).filter(Boolean).map((m) => [m![1], m![2]]));
  return createClient(env.API_URL!, env.SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
}

export async function signIn(page: Page, email: string, next = "/") {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("gala-dev-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).last().click();
  await expect(page).toHaveURL(new RegExp(`${next.replace(/[?]/g, "\\?")}$`));
}
