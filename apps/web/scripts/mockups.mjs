#!/usr/bin/env node
// Captures the web mockup gallery from the RUNNING app (pnpm dev on :4200, seeded local DB).
// Output: docs/design/mockups/web/<name>-<390|1440>-<light|dark>.png
import { chromium } from "@playwright/test";
import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const out = join(import.meta.dirname, "../../../docs/design/mockups/web");
const base = process.env.BASE_URL ?? "http://localhost:4200";

function exe() {
  const cache = join(homedir(), "Library/Caches/ms-playwright");
  for (const d of existsSync(cache) ? readdirSync(cache).filter((d) => /^chromium-\d+$/.test(d)).sort().reverse() : []) {
    const p = join(cache, d, "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing");
    if (existsSync(p)) return p;
  }
}

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ?? exe() });

async function session(email) {
  if (!email) return undefined;
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(`${base}/login`);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("gala-dev-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).last().click();
  await page.waitForURL(`${base}/`);
  const state = await ctx.storageState();
  await ctx.close();
  return state;
}

const states = { anon: undefined, alex: await session("alex@gala.test"), mod: await session("mod@gala.test") };

// Resolve ids for detail pages from the public feed.
const probe = await (await browser.newContext()).newPage();
await probe.goto(`${base}/`);
const postHref = await probe.locator("article:visible a[href^='/p/']").filter({ hasText: "A Saturday plan for BGC" }).first().getAttribute("href");
await probe.goto(`${base}/u/nina_and_paolo?tab=collections`);
const collectionHref = await probe.locator("a[href^='/c/']:visible").first().getAttribute("href");

const SHOTS = [
  { name: "01-discover", path: "/", who: "anon" },
  { name: "02-post-detail", path: postHref, who: "anon" },
  { name: "03-search-results", path: "/search?occasion=date-night&neighborhood=bgc", who: "anon" },
  { name: "04-explore", path: "/search", who: "anon" },
  { name: "05-place", path: "/place/ayala-triangle-gardens", who: "anon" },
  { name: "06-profile", path: "/u/mara_eats", who: "anon" },
  { name: "07-public-collection", path: collectionHref, who: "anon" },
  { name: "08-login", path: "/login", who: "anon" },
  { name: "09-saved", path: "/saved", who: "alex" },
  { name: "10-create", path: "/create", who: "alex" },
  { name: "11-admin-queue", path: "/admin", who: "mod" },
  { name: "12-admin-reports", path: "/admin?tab=reports", who: "mod" },
];

const VIEWPORTS = [
  { w: 390, h: 844, mobile: true },
  { w: 1440, h: 960, mobile: false },
];

let n = 0;
for (const shot of SHOTS) {
  for (const vp of VIEWPORTS) {
    for (const scheme of ["light", "dark"]) {
      const ctx = await browser.newContext({
        viewport: { width: vp.w, height: vp.h },
        deviceScaleFactor: 2,
        isMobile: vp.mobile,
        hasTouch: vp.mobile,
        colorScheme: scheme,
        reducedMotion: "reduce",
        storageState: states[shot.who],
      });
      const page = await ctx.newPage();
      await page.goto(`${base}${shot.path}`, { waitUntil: "networkidle" });
      await page.evaluate(async () => {
        await document.fonts.ready;
        // Load lazy images in the first two screens, then return to the top.
        window.scrollTo(0, window.innerHeight * 1.5);
        await new Promise((r) => setTimeout(r, 400));
        window.scrollTo(0, 0);
        await Promise.all([...document.images].filter((i) => !i.complete).map((i) => new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 4000); })));
      });
      await page.waitForTimeout(250);
      await page.screenshot({ path: join(out, `${shot.name}-${vp.w}-${scheme}.png`), fullPage: false });
      await ctx.close();
      n++;
    }
  }
}
await browser.close();
console.log(`Captured ${n} screenshots → ${out}`);
