#!/usr/bin/env node
// Uploads seed photos to the LOCAL Supabase stack's `post-media` bucket.
// Reads the local service-role key from `supabase status` — refuses to run against a non-local URL.
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(
  execFileSync(join(root, "node_modules/.bin/supabase"), ["status", "-o", "env"], { cwd: root, encoding: "utf8" })
    .split("\n")
    .map((l) => l.match(/^([A-Z_]+)="?(.*?)"?$/))
    .filter(Boolean)
    .map((m) => [m[1], m[2]]),
);
const url = env.API_URL;
const key = env.SERVICE_ROLE_KEY ?? env.SECRET_KEY;
if (!url || !key) throw new Error("Local Supabase is not running — run `pnpm db:start` first.");
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(url)) throw new Error(`Refusing to seed non-local URL ${url}`);

const supabase = createClient(url, key, { auth: { persistSession: false } });
const manifest = JSON.parse(await readFile(join(root, "supabase/seed-media/manifest.json"), "utf8"));
let n = 0;
for (const [path, file] of Object.entries(manifest)) {
  const body = await readFile(join(root, "supabase/seed-media", file));
  // upsert: re-seeding must overwrite rather than collide with an existing object.
  const { error } = await supabase.storage.from("post-media").upload(path, body, {
    contentType: "image/jpeg",
    upsert: true,
    cacheControl: "31536000",
  });
  if (error) throw new Error(`${path}: ${error.message}`);
  n++;
}
console.log(`Uploaded ${n} seed photos to ${url}`);
