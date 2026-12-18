// Checks a page for errors, accessibility violations, overflow, outside requests, metadata and small touch targets.
import { args, sizes, browser, page, walk, watch, inspect, deadline } from "./lib.mjs";

const { url, flags } = args(`Usage: node check.mjs <url> [options]
  --sizes <list>   "quick" (default), "default", or e.g. 360x800,1440x900
  --reduced        emulate prefers-reduced-motion
  --no-webgl       run with WebGL disabled (checks the flat fallback)
  --allow <list>   comma-separated origins that may be requested (besides the page's own)`);
deadline(Number(flags.timeout) || 120);
const allowed = [new URL(url).origin, ...String(flags.allow || "").split(",").filter(Boolean)];
const b = await browser({ webgl: !flags["no-webgl"] });
let problems = 0;

const results = await Promise.all(sizes({ sizes: flags.sizes || "quick" }).map(async (s) => {
  const p = await page(b, s, { reduced: !!flags.reduced }), w = watch(p, allowed);
  await p.goto(url, { waitUntil: "load" }); await p.waitForTimeout(1500); await walk(p); await p.waitForTimeout(1500);
  const r = await inspect(p, s.phone);
  await p.context().close();
  const lines = [], add = (label, items) => { if (items.length) { problems += items.length; lines.push(`  ${label}:`, ...items.map((i) => "    " + i)); } };
  add("errors", w.errors); add("failed requests", w.failed); add("outside requests", [...w.outside]);
  add("accessibility (axe)", r.axe);
  if (r.overflow > 0) add("horizontal overflow", [`${r.overflow}px wider than the screen`, ...r.wide]);
  add("duplicate ids", r.dupIds); add("missing", r.missing); add("touch targets under 24px", r.small);
  return `${s.name}${r.html ? ` (html data: ${r.html})` : ""}: ${lines.length ? "" : "no problems"}\n${lines.join("\n")}`;
}));
await b.close();
console.log(results.join("\n").trim());
console.log(problems ? `\n${problems} problem(s).` : "\nAll checks passed.");
process.exit(problems ? 1 : 0);
