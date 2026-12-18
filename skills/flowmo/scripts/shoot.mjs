// Screenshots a page at every screen class, down its whole length, and builds one contact sheet per size.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
import { args, sizes, browser, page, deadline } from "./lib.mjs";

const { url, flags } = args(`Usage: node shoot.mjs <url> [options]
  --out <dir>        output folder (default ./flowmo-out/shots)
  --sizes <list>     "quick", "default", or e.g. 390x844,1440x900@2 (default: all screen classes)
  --at <selectors>   comma-separated selectors to centre and shoot, instead of stepping down the page
  --max <n>          most screenshots per size when stepping (default 10)
  --wait <ms>        wait after load and after each scroll (default 2000 / 900)
  --reduced          emulate prefers-reduced-motion
  --no-webgl         run with WebGL disabled`);
deadline(Number(flags.timeout) || 240);
const out = path.resolve(flags.out || "flowmo-out/shots"), max = Number(flags.max) || 10;
const settle = Number(flags.wait) || 2000, step = Math.max(400, settle * 0.45);
fs.mkdirSync(out, { recursive: true });
const b = await browser({ webgl: !flags["no-webgl"] });
const errors = [];

// Sizes run two at a time: enough to be quick without overloading the GPU.
const list = sizes(flags), shots = {};
for (let i = 0; i < list.length; i += 2) await Promise.all(list.slice(i, i + 2).map(async (s) => {
  const p = await page(b, s, { reduced: !!flags.reduced });
  p.on("pageerror", (e) => errors.push(`${s.name} page error: ${e.message}`));
  p.on("console", (m) => m.type() === "error" && errors.push(`${s.name} console: ${m.text().slice(0, 200)}`));
  await p.goto(url, { waitUntil: "load" }); await p.waitForTimeout(settle);
  const files = (shots[s.name] = []), shoot = async (label) => { const f = `${s.name}-${label}.png`; await p.screenshot({ path: path.join(out, f) }); files.push(f); };
  if (flags.at) {
    for (const sel of String(flags.at).split(",")) {
      const found = await p.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return false; const r = e.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + r.height / 2 - innerHeight / 2, behavior: "instant" }); return true; }, sel.trim());
      if (!found) { errors.push(`${s.name}: no element matches ${sel}`); continue; }
      await p.waitForTimeout(step); await shoot(sel.trim().replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, ""));
    }
  } else {
    const H = await p.evaluate(() => document.documentElement.scrollHeight), n = Math.min(max, Math.ceil(H / s.height));
    for (let k = 0; k < n; k++) {
      const y = n === 1 ? 0 : Math.round(((H - s.height) * k) / (n - 1));
      await p.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), y); await p.waitForTimeout(k ? step : 0);
      await shoot(String(k).padStart(2, "0"));
    }
    if (H / s.height > max) errors.push(`${s.name}: page is ${Math.round(H / s.height)} screens tall; shots are spread evenly, raise --max to see every screen`);
  }
  await p.context().close();
}));
await b.close();

// One contact sheet per size, rendered by the browser itself (no image library needed).
const b2 = await browser({ webgl: false }), sheets = [];
for (const [name, files] of Object.entries(shots)) {
  if (!files.length) continue;
  const [w, h] = name.split("@")[0].split("x").map(Number), cols = Math.min(files.length, w > h ? 3 : 6), cell = Math.round(1800 / cols), html = path.join(out, `sheet-${name}.html`);
  fs.writeFileSync(html, `<body style="margin:0;background:#222;display:grid;grid-template-columns:repeat(${cols},${cell}px);gap:6px;padding:6px;width:max-content">${files.map((f) => `<img src="${f}" style="width:${cell}px;aspect-ratio:${w}/${h};display:block">`).join("")}</body>`);
  const p = await b2.newPage({ viewport: { width: cols * (cell + 6) + 6, height: 400 } });
  await p.goto(pathToFileURL(html).href); await p.waitForLoadState("load");
  const f = path.join(out, `sheet-${name}.png`); await p.screenshot({ path: f, fullPage: true }); sheets.push(f); fs.rmSync(html); await p.close();
}
await b2.close();

console.log(`Shots in ${out}`);
for (const [name, files] of Object.entries(shots)) console.log(`  ${name}: ${files.length} shots`);
console.log("Contact sheets (open each one):"); sheets.forEach((f) => console.log("  " + f));
if (errors.length) { console.log("Problems:"); errors.forEach((e) => console.log("  " + e)); }
process.exit(0);
