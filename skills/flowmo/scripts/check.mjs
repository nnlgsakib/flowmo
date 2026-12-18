// Checks a page for errors, accessibility violations, overflow, outside requests, metadata and small touch targets.
import fs from "node:fs"; import { createRequire } from "node:module";
import { args, sizes, browser, page, walk, deadline } from "./lib.mjs";

const { url, flags } = args(`Usage: node check.mjs <url> [options]
  --sizes <list>   "quick" (default), "default", or e.g. 360x800,1440x900
  --reduced        emulate prefers-reduced-motion
  --no-webgl       run with WebGL disabled (checks the flat fallback)
  --allow <list>   comma-separated origins that may be requested (besides the page's own)`);
deadline(Number(flags.timeout) || 120);
const axe = fs.readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const origin = new URL(url).origin, allowed = [origin, ...String(flags.allow || "").split(",").filter(Boolean)];
const b = await browser({ webgl: !flags["no-webgl"] });
let problems = 0;
const list = sizes({ sizes: flags.sizes || "quick" });

const results = await Promise.all(list.map(async (s) => {
  const p = await page(b, s, { reduced: !!flags.reduced }), log = [], outside = new Set(), failed = [];
  p.on("pageerror", (e) => log.push("page error: " + e.message));
  p.on("console", (m) => m.type() === "error" && log.push("console error: " + m.text().slice(0, 240)));
  p.on("request", (r) => { const u = r.url(); if (!/^(data|blob|about):/.test(u) && !allowed.some((o) => u.startsWith(o))) outside.add(u); });
  p.on("requestfailed", (r) => failed.push(`${r.failure()?.errorText} ${r.url()}`));
  p.on("response", (r) => r.status() >= 400 && failed.push(`${r.status()} ${r.url()}`));
  await p.goto(url, { waitUntil: "load" }); await p.waitForTimeout(1500); await walk(p); await p.waitForTimeout(1500);

  const page_ = await p.evaluate(({ phone }) => {
    const W = innerWidth, wide = [];
    for (const e of document.body.querySelectorAll("*")) {
      const r = e.getBoundingClientRect();
      if (r.width && r.right > W + 1 && getComputedStyle(e).position !== "fixed") {
        let clipped = false; for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if (o !== "visible") { clipped = true; break; } }
        if (!clipped) wide.push(`${e.tagName.toLowerCase()}${e.id ? "#" + e.id : ""}${e.classList.length ? "." + [...e.classList].join(".") : ""} (${Math.round(r.right - W)}px)`);
      }
    }
    const ids = {}; document.querySelectorAll("[id]").forEach((e) => (ids[e.id] = (ids[e.id] || 0) + 1));
    const meta = (q) => document.querySelector(q)?.getAttribute("content");
    const small = phone ? [...document.querySelectorAll("a[href], button, input, select, textarea, [role=button], [tabindex]:not([tabindex='-1'])")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && (r.width < 24 || r.height < 24) && getComputedStyle(e).visibility !== "hidden"; }).map((e) => `${e.tagName.toLowerCase()} "${(e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 30)}" ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`) : [];
    return {
      overflow: document.documentElement.scrollWidth - W, wide: wide.slice(0, 6),
      dupIds: Object.entries(ids).filter(([, n]) => n > 1).map(([id, n]) => `${id} x${n}`),
      missing: [!document.title && "title", !document.documentElement.lang && "html lang", !meta('meta[name="description"]') && "meta description", !meta('meta[name="viewport"]') && "meta viewport", !meta('meta[property="og:image"]') && "og:image", !document.querySelector("h1") && "h1", document.querySelectorAll("h1").length > 1 && "more than one h1"].filter(Boolean),
      small: small.slice(0, 8), html: Object.keys(document.documentElement.dataset).join(" "),
    };
  }, { phone: s.phone });
  await p.evaluate(axe);
  const v = (await p.evaluate(() => axe.run(document, { resultTypes: ["violations"] }))).violations;
  await p.context().close();

  const lines = [], add = (label, items) => { if (items.length) { problems += items.length; lines.push(`  ${label}:`, ...items.map((i) => "    " + i)); } };
  add("errors", log); add("failed requests", failed); add("outside requests", [...outside]);
  add("accessibility (axe)", v.map((x) => `${x.id} [${x.impact}] ${x.nodes.length}x: ${x.help} e.g. ${x.nodes[0]?.target.join(" ")}`));
  if (page_.overflow > 0) add("horizontal overflow", [`${page_.overflow}px wider than the screen`, ...page_.wide]);
  add("duplicate ids", page_.dupIds); add("missing", page_.missing); add("touch targets under 24px", page_.small);
  return `${s.name}${page_.html ? ` (html data: ${page_.html})` : ""}: ${lines.length ? "" : "no problems"}\n${lines.join("\n")}`;
}));
await b.close();
console.log(results.join("\n").trim());
console.log(problems ? `\n${problems} problem(s).` : "\nAll checks passed.");
process.exit(problems ? 1 : 0);
