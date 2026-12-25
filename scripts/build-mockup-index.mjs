#!/usr/bin/env node
// Builds docs/design/mockups/index.html from whatever screenshots exist in web/ and mobile/.
import { existsSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = join(import.meta.dirname, "..", "docs", "design", "mockups");
const list = (sub) => (existsSync(join(dir, sub)) ? readdirSync(join(dir, sub)).filter((f) => f.endsWith(".png")).sort() : []);
const web = list("web");
const mobile = list("mobile");
const title = (f) => f.replace(/\.png$/, "").replace(/^\d+-/, "").replace(/-/g, " ");

const groups = (files, sub) => {
  const byScreen = new Map();
  for (const f of files) {
    const key = f.replace(/-(390|1440)?-?(light|dark)\.png$/, "").replace(/-(light|dark)\.png$/, "");
    if (!byScreen.has(key)) byScreen.set(key, []);
    byScreen.get(key).push(f);
  }
  return [...byScreen.entries()]
    .map(
      ([key, fs]) => `<section><h3>${title(key + ".png")}</h3><div class="row">${fs
        .map((f) => `<figure><a href="${sub}/${f}"><img loading="lazy" src="${sub}/${f}" alt="${title(f)}"></a><figcaption>${f.match(/(390|1440)/)?.[0] ?? "iPhone"} · ${f.includes("dark") ? "dark" : "light"}</figcaption></figure>`)
        .join("")}</div></section>`,
    )
    .join("\n");
};

writeFileSync(
  join(dir, "index.html"),
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Gala mockups</title>
<style>
:root{color-scheme:light dark;--bg:#FBFAF7;--fg:#1C1A17;--mut:#6B665E;--card:#F3F1EC}
@media (prefers-color-scheme:dark){:root{--bg:#0E0D0C;--fg:#F4F1EC;--mut:#A8A29A;--card:#211F1C}}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.5 system-ui,-apple-system,sans-serif;padding:32px 16px}
main{max-width:1400px;margin:auto}h1{font:400 44px/1.05 Georgia,serif;letter-spacing:-.02em;margin:0}
h2{margin:48px 0 8px;font-size:22px}h3{text-transform:capitalize;font-size:15px;margin:28px 0 10px}
p{color:var(--mut);max-width:70ch}.row{display:flex;gap:16px;overflow-x:auto;padding-bottom:8px}
figure{margin:0;flex:0 0 auto}img{display:block;height:420px;width:auto;border-radius:12px;background:var(--card)}
figcaption{font-size:12px;color:var(--mut);margin-top:6px}a{color:inherit}
</style></head><body><main>
<h1>Gala — mockup gallery</h1>
<p>Every image is a real screenshot of the implemented app running against the seeded local database (sample content is labelled as such). Web captures are at 390&nbsp;px and 1440&nbsp;px in light and dark; mobile captures are from the iOS Simulator. Design spec: <a href="../design-system.md">design-system.md</a>.</p>
<h2>Native app (iOS Simulator)</h2>
${mobile.length ? groups(mobile, "mobile") : "<p>No mobile captures yet — see docs/design/README.md.</p>"}
<h2>Web</h2>
${groups(web, "web")}
</main></body></html>
`,
);
console.log(`index.html: ${web.length} web, ${mobile.length} mobile screenshots`);
