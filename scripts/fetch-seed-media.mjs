#!/usr/bin/env node
// Fetches freely licensed demo photography from Wikimedia Commons for local seed data.
// Only CC0 / Public domain / CC BY / CC BY-SA files are accepted; attribution is recorded in
// supabase/seed-media/credits.json and shown in the apps next to each photo.
//
// Usage: node scripts/fetch-seed-media.mjs            (skips files that already exist)
//        node scripts/fetch-seed-media.mjs --force
//
// The results are committed so seeding never depends on the network. Re-run only to refresh.

import { mkdir, readFile, writeFile, access } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "supabase", "seed-media");
const UA = "GalaDevSeed/0.1 (local development seed script)";
const ACCEPTED = /^(CC0|Public domain|PD|CC BY(-SA)? [0-9.]+( .*)?)$/i;
const force = process.argv.includes("--force");

// key → Commons search query. Keys are referenced by supabase/seed.sql (seed/<key>.jpg).
// `skip` lets a curator reject the nth result after reviewing the contact sheet.
const WANTED = [
  ["ayala-triangle", "Ayala Triangle Gardens"],
  ["ayala-triangle-2", "Ayala Triangle Gardens Plaza", 0],
  ["high-street", "Bonifacio High Street"],
  ["high-street-2", "Bonifacio High Street Taguig", 1],
  ["legazpi-market", "Legazpi Sunday Market"],
  ["mind-museum", "The Mind Museum Taguig"],
  ["ayala-museum", "Ayala Museum Makati"],
  ["greenbelt", "Greenbelt Makati park"],
  ["sycip-park", "Washington SyCip Park"],
  ["burgos-circle", "Burgos Circle Bonifacio"],
  ["power-plant", "Power Plant Mall Rockwell"],
  ["american-cemetery", "Manila American Cemetery"],
  ["bgc-skyline", "Bonifacio Global City skyline"],
  ["bgc-night", "Bonifacio Global City night"],
  ["makati-skyline", "Makati skyline night"],
  ["makati-street", "Ayala Avenue Makati"],
  ["poblacion", "Poblacion Makati street"],
  ["sisig", "Sizzling sisig"],
  ["halo-halo", "Halo-halo dessert"],
  ["bibingka", "Bibingka"],
  ["ube", "Ube halaya"],
  ["tapsilog", "Tapsilog"],
  ["lechon", "Lechon kawali"],
  ["pancit", "Pancit canton"],
  ["lumpia", "Lumpiang shanghai"],
  ["turon", "Turon banana"],
  ["ensaymada", "Ensaymada"],
  ["arroz-caldo", "Arroz caldo"],
  ["latte-art", "Latte art"],
  ["pour-over", "Pour-over coffee"],
  ["cafe-interior", "Coffee shop interior"],
  ["cocktail", "Cocktail glass bar"],
  ["bookshop", "Bookstore interior"],
  ["sinigang", "Sinigang"],
  ["adobo", "Chicken adobo"],
  ["buko-pie", "Buko pie"],
  ["calamansi", "Calamansi juice"],
  ["iced-coffee", "Iced coffee glass"],
  ["croissant", "Croissant bakery"],
  ["ramen", "Ramen bowl"],
];

const api = (q) =>
  "https://commons.wikimedia.org/w/api.php?" +
  new URLSearchParams({
    action: "query",
    generator: "search",
    gsrsearch: `${q} filetype:bitmap`,
    gsrnamespace: "6",
    gsrlimit: "12",
    prop: "imageinfo",
    iiprop: "url|size|mime|extmetadata",
    iiurlwidth: "1280",
    iiextmetadatafilter: "LicenseShortName|Artist|LicenseUrl|ObjectName",
    format: "json",
  });

const strip = (html = "") => html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const exists = (p) => access(p).then(() => true, () => false);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  await mkdir(outDir, { recursive: true });
  const creditsPath = join(outDir, "credits.json");
  const credits = (await exists(creditsPath)) ? JSON.parse(await readFile(creditsPath, "utf8")) : {};

  for (const [key, query, skip = 0] of WANTED) {
    const file = join(outDir, `${key}.jpg`);
    if (!force && (await exists(file)) && credits[key]) continue;
    let data;
    for (let attempt = 0; attempt < 4; attempt++) {
      const res = await fetch(api(query), { headers: { "User-Agent": UA } });
      const text = await res.text();
      try {
        data = JSON.parse(text);
        break;
      } catch {
        await sleep(5000 * (attempt + 1)); // rate limited — back off
      }
    }
    const pages = Object.values(data?.query?.pages ?? {}).sort((a, b) => a.index - b.index);
    const ok = pages.filter((p) => {
      const ii = p.imageinfo?.[0];
      const lic = ii?.extmetadata?.LicenseShortName?.value ?? "";
      const ratio = ii ? ii.width / ii.height : 0;
      return ii && ii.mime === "image/jpeg" && ii.width >= 1000 && ratio < 2 && ratio > 0.5 && ACCEPTED.test(lic);
    });
    const pick = ok[skip] ?? ok[0];
    if (!pick) {
      console.warn(`✗ ${key}: no acceptable result for "${query}"`);
      continue;
    }
    const ii = pick.imageinfo[0];
    const img = await fetch(ii.thumburl, { headers: { "User-Agent": UA } });
    if (!img.ok) {
      console.warn(`✗ ${key}: download failed ${img.status}`);
      continue;
    }
    await writeFile(file, Buffer.from(await img.arrayBuffer()));
    credits[key] = {
      title: pick.title.replace(/^File:/, ""),
      author: strip(ii.extmetadata?.Artist?.value) || "Unknown",
      license: ii.extmetadata?.LicenseShortName?.value,
      licenseUrl: ii.extmetadata?.LicenseUrl?.value ?? null,
      source: ii.descriptionurl,
      width: ii.thumbwidth,
      height: ii.thumbheight,
    };
    console.log(`✓ ${key} ← ${credits[key].title} (${credits[key].license})`);
    await writeFile(creditsPath, JSON.stringify(credits, null, 2) + "\n");
    await sleep(1500);
  }
  await writeFile(creditsPath, JSON.stringify(credits, null, 2) + "\n");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
