// Shared helpers: argument parsing, browser launch, viewport sizes.
import { chromium } from "playwright-core";

export const SIZES = {
  default: ["360x800", "390x844", "844x390", "820x1180", "1440x900", "1920x1080", "3440x1440"],
  quick: ["390x844", "1440x900"],
};

/** Parses `<url> --flag value --switch` into { url, flags }. */
export function args(usage) {
  const a = process.argv.slice(2), flags = {};
  let url;
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith("--")) { const k = a[i].slice(2); flags[k] = a[i + 1] && !a[i + 1].startsWith("--") ? a[++i] : true; }
    else url ??= a[i];
  }
  if (!url || flags.help) { console.log(usage); process.exit(url ? 0 : 2); }
  if (!/^[a-z]+:\/\//i.test(url) && !url.startsWith("file:")) url = "http://" + url;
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
