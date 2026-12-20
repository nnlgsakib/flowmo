// Shared helpers: argument parsing, browser launch, viewport sizes.
import fs from "node:fs";
import { chromium } from "playwright-core";

export const SIZES = {
  default: ["360x800", "390x844", "844x390", "820x1180", "1440x900", "1920x1080", "3440x1440"],
  quick: ["390x844", "1440x900"],
};

/** Parses `<url> --flag value --switch` into { url, flags }. With file = true the first argument is a file path. */
export function args(usage, file = false) {
  const a = process.argv.slice(2), flags = {};
  let url;
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith("--")) { const k = a[i].slice(2); flags[k] = a[i + 1] && !a[i + 1].startsWith("--") ? a[++i] : true; }
    else url ??= a[i];
  }
  if (!url || flags.help) { console.log(usage); process.exit(url ? 0 : 2); }
  if (!file && !/^[a-z]+:\/\//i.test(url) && !url.startsWith("file:")) url = "http://" + url;
  return { url, flags };
}

/** "390x844" or "390x844@3" -> { width, height, dpr, phone } */
export function size(s) {
  const [wh, dpr] = s.split("@"), [width, height] = wh.split("x").map(Number);
  return { name: s, width, height, dpr: Number(dpr) || (width < 900 ? 2 : 1), phone: Math.min(width, height) < 600 };
}
export const sizes = (flags) => (flags.sizes ? (SIZES[flags.sizes] ?? flags.sizes.split(",")) : SIZES.default).map(size);

/** Launches Chrome, Edge or Playwright's Chromium, with the GPU on so WebGL renders like a real browser. */
export async function browser({ webgl = true } = {}) {
  const gpu = webgl ? ["--enable-gpu", "--ignore-gpu-blocklist", ...(process.platform === "win32" ? ["--use-angle=d3d11"] : [])] : ["--disable-3d-apis", "--disable-webgl", "--disable-webgl2"];
  for (const channel of [process.env.FLOWMO_CHANNEL, "chrome", "msedge", undefined]) {
    if (channel === "") continue;
    try { return await chromium.launch({ channel, headless: true, args: gpu }); } catch { /* try the next one */ }
  }
  console.error("No browser found. Install Chrome or Edge, or run: npx playwright install chromium");
  process.exit(2);
}

/** A context and page for one viewport. */
export async function page(b, s, { reduced = false } = {}) {
  const ctx = await b.newContext({ viewport: { width: s.width, height: s.height }, deviceScaleFactor: s.dpr, isMobile: s.phone, hasTouch: s.phone, reducedMotion: reduced ? "reduce" : "no-preference" });
  return ctx.newPage();
}

/** Scrolls the whole page once so lazy content and scroll-triggered states load, then returns to the top. */
export async function walk(p, pause = 120) {
  const H = await p.evaluate(() => document.documentElement.scrollHeight), h = p.viewportSize().height;
  for (let y = 0; y < H; y += h * 0.8) { await p.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), y); await p.waitForTimeout(pause); }
  await p.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
}

/** Kills the run if it hangs. */
export const deadline = (s) => setTimeout(() => { console.error(`Stopped after ${s}s`); process.exit(1); }, s * 1000).unref();

/** Records errors, failed requests and requests to other origins while a page runs. */
export function watch(p, allowed = []) {
  const w = { errors: [], failed: [], outside: new Set() };
  p.on("pageerror", (e) => w.errors.push("page error: " + e.message));
  p.on("console", (m) => m.type() === "error" && w.errors.push("console error: " + m.text().slice(0, 240)));
  p.on("request", (r) => { const u = r.url(); if (allowed.length && !/^(data|blob|about|file):/.test(u) && !allowed.some((o) => u.startsWith(o))) w.outside.add(u); });
  p.on("requestfailed", (r) => w.failed.push(`${r.failure()?.errorText} ${r.url()}`));
  p.on("response", (r) => r.status() >= 400 && w.failed.push(`${r.status()} ${r.url()}`));
  return w;
}

let axeSource;
/** Inspects the current page: overflow, duplicate ids, metadata, small touch targets, axe violations. */
export async function inspect(p, phone) {
  const r = await p.evaluate(({ phone }) => {
    const W = innerWidth, wide = [];
    for (const e of document.body.querySelectorAll("*")) {
      const b = e.getBoundingClientRect();
      if (b.width && b.right > W + 1 && getComputedStyle(e).position !== "fixed") {
        let clipped = false; for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) if (getComputedStyle(a).overflowX !== "visible") { clipped = true; break; }
        if (!clipped) wide.push(`${e.tagName.toLowerCase()}${e.id ? "#" + e.id : ""}${e.classList.length ? "." + [...e.classList].join(".") : ""} (${Math.round(b.right - W)}px)`);
      }
    }
    const ids = {}; document.querySelectorAll("[id]").forEach((e) => (ids[e.id] = (ids[e.id] || 0) + 1));
    const meta = (q) => document.querySelector(q)?.getAttribute("content");
    const small = phone ? [...document.querySelectorAll("a[href], button, input, select, textarea, [role=button], [tabindex]:not([tabindex='-1'])")].filter((e) => { const b = e.getBoundingClientRect(); return b.width && b.height && (b.width < 24 || b.height < 24) && getComputedStyle(e).visibility !== "hidden"; }).map((e) => { const b = e.getBoundingClientRect(); return `${e.tagName.toLowerCase()} "${(e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 30)}" ${Math.round(b.width)}x${Math.round(b.height)}`; }) : [];
    return {
      overflow: document.documentElement.scrollWidth - W, wide: wide.slice(0, 6),
      dupIds: Object.entries(ids).filter(([, n]) => n > 1).map(([id, n]) => `${id} x${n}`),
      missing: [!document.title && "title", !document.documentElement.lang && "html lang", !meta('meta[name="description"]') && "meta description", !meta('meta[name="viewport"]') && "meta viewport", !meta('meta[property="og:image"]') && "og:image", !document.querySelector("h1") && "h1", document.querySelectorAll("h1").length > 1 && "more than one h1"].filter(Boolean),
      small: small.slice(0, 8), html: Object.keys(document.documentElement.dataset).join(" "),
    };
  }, { phone });
  axeSource ??= fs.readFileSync((await import("node:module")).createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
  await p.evaluate(axeSource);
  r.axe = (await p.evaluate(() => axe.run(document, { resultTypes: ["violations"] }))).violations.map((x) => `${x.id} [${x.impact}] ${x.nodes.length}x: ${x.help} e.g. ${x.nodes[0]?.target.join(" ")}`);
  return r;
}

/** Reads a JSON input file, or stops with a clear message. */
export function json(file) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { console.error(`Cannot read ${file}: ${e.message}`); process.exit(2); }
}
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
