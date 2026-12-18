// Runs task tests: each test's own assertions at every size, then the standard gates
// (no page or console errors, no failed requests, no horizontal overflow, no duplicate ids, no axe violations).
// A folder runs every *.test.mjs in it, in name order: the regression suite.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url"; import assert from "node:assert/strict";
import { size, sizes as sizeList, browser, page, watch, inspect, deadline } from "./lib.mjs";

const a = process.argv.slice(2), flags = {}, pos = [];
for (let i = 0; i < a.length; i++) a[i].startsWith("--") ? (flags[a[i].slice(2)] = a[i + 1] && !a[i + 1].startsWith("--") ? a[++i] : true) : pos.push(a[i]);
if (pos.length < 2 || flags.help) {
  console.log(`Usage: node task.mjs <url> <test file or folder>... [options]
  --sizes <list>   override every test's sizes: "quick", "default", or e.g. 390x844,1440x900
  --out <dir>      screenshots (default ./flowmo-out/tasks)
  --no-gates       run only the test's own assertions
  --reduced        emulate prefers-reduced-motion
  --no-webgl       run with WebGL disabled

A test file exports a default async function and, optionally, its settings:
  export const sizes = ["390x844", "1440x900"];   // default: phone and laptop
  export const path = "/";                          // page to open
  export const gates = { small: true };             // also fail on touch targets under 24px
  export default async ({ page, size, assert, text, visible, center, shot, ready }) => { ... };`);
  process.exit(pos.length < 2 ? 2 : 0);
}
let url = pos[0]; if (!/^[a-z]+:\/\//i.test(url)) url = "http://" + url;
const files = pos.slice(1).flatMap((f) => fs.statSync(f).isDirectory() ? fs.readdirSync(f).filter((n) => n.endsWith(".test.mjs")).sort().map((n) => path.join(f, n)) : [f]);
if (!files.length) { console.error("No *.test.mjs files found."); process.exit(2); }
const out = path.resolve(flags.out || "flowmo-out/tasks"); fs.mkdirSync(out, { recursive: true });
deadline(Number(flags.timeout) || 60 + files.length * 60);
const origin = new URL(url).origin, b = await browser({ webgl: !flags["no-webgl"] });
let failed = 0, total = 0;

const withTimeout = (p, ms, what) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(`${what} took longer than ${ms / 1000}s`)), ms))]);

for (const file of files) {
  const mod = await import(pathToFileURL(path.resolve(file)).href), name = path.basename(file, ".test.mjs");
  const list = flags.sizes ? sizeList(flags) : (mod.sizes ?? ["390x844", "1440x900"]).map(size);
  console.log(`${name}${mod.task ? `  (${mod.task})` : ""}`);
  for (let i = 0; i < list.length; i += 2) {
    const rows = await Promise.all(list.slice(i, i + 2).map(async (s) => {
      const p = await page(b, s, { reduced: !!flags.reduced }), w = watch(p, [origin]), shots = [], fail = [];
      const h = {
        page: p, size: s, assert,
        text: async (sel) => (await p.locator(sel).first().textContent())?.trim().replace(/\s+/g, " "),
        visible: (sel) => p.locator(sel).first().isVisible(),
        center: async (sel, wait = 700) => { await p.locator(sel).first().evaluate((e) => { const r = e.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + r.height / 2 - innerHeight / 2, behavior: "instant" }); }); await p.waitForTimeout(wait); },
        shot: async (label) => { const f = path.join(out, `${name}-${s.name}-${label}.png`); await p.screenshot({ path: f }); shots.push(f); },
        ready: (ms = 10000) => p.waitForFunction(() => "ready" in document.documentElement.dataset || "flat" in document.documentElement.dataset, null, { timeout: ms }),
      };
      try {
        await p.goto(new URL(mod.path ?? "/", url).href, { waitUntil: "load" }); await p.waitForTimeout(500);
        await withTimeout(mod.default(h), Number(flags["test-timeout"]) || 60000, "the test");
      } catch (e) { fail.push((e.code === "ERR_ASSERTION" ? "assertion: " : "error: ") + e.message.split("\n").filter(Boolean).slice(0, 6).join(" | ")); }
      if (!flags["no-gates"] && !p.isClosed()) {
        try {
          const r = await inspect(p, s.phone), g = { small: false, ...(mod.gates || {}) };
          w.errors.forEach((e) => fail.push("gate errors: " + e));
          w.failed.forEach((e) => fail.push("gate request: " + e));
          if (r.overflow > 0) fail.push(`gate overflow: ${r.overflow}px wider than the screen ${r.wide.join(", ")}`);
          r.dupIds.forEach((e) => fail.push("gate duplicate id: " + e));
          r.axe.forEach((e) => fail.push("gate axe: " + e));
          if (g.small) r.small.forEach((e) => fail.push("gate touch target: " + e));
        } catch (e) { fail.push("gate error: " + e.message); }
      }
      if (!p.isClosed()) { const f = path.join(out, `${name}-${s.name}.png`); await p.screenshot({ path: f }).then(() => shots.push(f), () => {}); }
      await p.context().close();
      total++; if (fail.length) failed++;
      return `  ${s.name.padEnd(10)} ${fail.length ? "FAIL" : "PASS"}  ${shots.length} shot(s)${fail.map((f) => "\n             " + f).join("")}`;
    }));
    console.log(rows.join("\n"));
  }
}
await b.close();
console.log(`\n${total - failed} of ${total} runs pass.${failed ? " Fix the failures, then run again." : " All green."}  Screenshots: ${out}`);
process.exit(failed ? 1 : 0);
