// Measures load (FCP, LCP, CLS, TBT, longest task, bytes) on desktop and a throttled phone,
// then frame cost while scrolling. --profile lists the functions that block the page during load.
import { args, size, browser, page, deadline } from "./lib.mjs";

const { url, flags } = args(`Usage: node perf.mjs <url> [options]
  --profile          also list the functions with the most self time during load
  --frames <size>    viewport for the scroll frame test (default 1440x900; try 2560x1440@2)
  --no-phone         skip the throttled phone run
Use a production build (next build && next start, vite build && vite preview, ...), not a dev server.`);
deadline(Number(flags.timeout) || 150);
const b = await browser();

const observe = () => {
  window.__f = { tbt: 0, longest: 0, cls: 0 };
  new PerformanceObserver((l) => l.getEntries().forEach((e) => { __f.tbt += Math.max(0, e.duration - 50); __f.longest = Math.max(__f.longest, e.duration); })).observe({ type: "longtask", buffered: true });
  new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) __f.cls += e.value; })).observe({ type: "layout-shift", buffered: true });
  new PerformanceObserver((l) => { const e = l.getEntries().at(-1); __f.lcp = e.startTime; __f.lcpEl = e.element ? e.element.tagName.toLowerCase() + (e.element.className && typeof e.element.className === "string" ? "." + e.element.className.trim().split(/\s+/).join(".") : "") : "?"; }).observe({ type: "largest-contentful-paint", buffered: true });
};

async function load(label, s, slow) {
  const p = await page(b, s), cdp = await p.context().newCDPSession(p);
  if (slow) {
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
  }
  if (flags.profile && !slow) { await cdp.send("Profiler.enable"); await cdp.send("Profiler.setSamplingInterval", { interval: 200 }); await cdp.send("Profiler.start"); }
  await p.addInitScript(observe);
  await p.goto(url, { waitUntil: "load", timeout: 60000 }); await p.waitForTimeout(slow ? 5000 : 3000);
  const m = await p.evaluate(() => {
    const res = performance.getEntriesByType("resource"), nav = performance.getEntriesByType("navigation")[0], kb = (a) => Math.round(a.reduce((t, r) => t + (r.transferSize || r.encodedBodySize || 0), 0) / 1024);
    return { ...__f, fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime, requests: res.length + 1, total: kb([...res, nav]), js: kb(res.filter((r) => /\.m?js(\?|$)/.test(r.name))), css: kb(res.filter((r) => /\.css(\?|$)/.test(r.name))), font: kb(res.filter((r) => /\.(woff2?|ttf|otf)(\?|$)/.test(r.name))), img: kb(res.filter((r) => r.initiatorType === "img" || /\.(png|jpe?g|webp|avif|gif|svg)(\?|$)/.test(r.name))), dom: document.getElementsByTagName("*").length };
  });
  const ms = (v) => (v == null ? "n/a" : Math.round(v) + " ms");
  console.log(`${label}\n  FCP ${ms(m.fcp)}  LCP ${ms(m.lcp)} (${m.lcpEl})  CLS ${m.cls.toFixed(3)}  TBT ${ms(m.tbt)}  longest task ${ms(m.longest)}\n  ${m.requests} requests, ${m.total} KB transferred: JS ${m.js} KB, CSS ${m.css} KB, fonts ${m.font} KB, images ${m.img} KB; ${m.dom} elements`);
  if (flags.profile && !slow) {
    const { profile } = await cdp.send("Profiler.stop"), byId = new Map(profile.nodes.map((n) => [n.id, n])), self = new Map();
    profile.samples.forEach((id, i) => { const f = byId.get(id).callFrame; if (["(idle)", "(program)", "(root)"].includes(f.functionName)) return; const k = `${f.functionName || "(anonymous)"}  ${f.url.split("/").pop() || "(native)"}:${f.lineNumber + 1}:${f.columnNumber + 1}`; self.set(k, (self.get(k) || 0) + (profile.timeDeltas[i] || 0)); });
    console.log("  Most self time during load (function  file:line:column):");
    [...self].sort((a, b) => b[1] - a[1]).slice(0, 12).forEach(([k, us]) => console.log(`    ${String(Math.round(us / 1000)).padStart(5)} ms  ${k}`));
  }
  await p.context().close();
}

async function frames(s) {
  const p = await page(b, s);
  await p.addInitScript(() => {
    // Time every requestAnimationFrame callback: the JavaScript work done per frame.
    window.__work = []; window.__gaps = []; let last = 0, acc = 0, pending = 0;
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => raf((t) => { const s = performance.now(); try { cb(t); } finally { acc += performance.now() - s; } });
    const tick = (t) => { if (last) { __gaps.push(t - last); __work.push(acc); } acc = 0; last = t; pending = raf(tick); };
    pending = raf(tick);
  });
  await p.goto(url, { waitUntil: "load" }); await p.waitForTimeout(3000);
  await p.evaluate(() => { __work.length = 0; __gaps.length = 0; });
  await p.mouse.move(s.width / 2, s.height / 2);
  const H = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight), steps = Math.min(240, Math.ceil(H / 60));
  for (let i = 0; i < steps; i++) { await p.mouse.wheel(0, H / steps); await p.waitForTimeout(16); }
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => {
    const q = (a, x) => { const s = [...a].sort((m, n) => m - n); return s[Math.min(s.length - 1, Math.floor(s.length * x))] || 0; };
    const med = q(__gaps, 0.5); return { n: __gaps.length, work: __work.reduce((a, b) => a + b, 0) / (__work.length || 1), work95: q(__work, 0.95), med, dropped: __gaps.filter((g) => g > med * 1.5).length };
  });
  console.log(`Scrolling at ${s.name}\n  ${r.n} frames, JS per frame ${r.work.toFixed(1)} ms average, ${r.work95.toFixed(1)} ms p95; frame interval ${r.med.toFixed(1)} ms; ${r.dropped} slow frames (${((r.dropped / (r.n || 1)) * 100).toFixed(1)}%)`);
  console.log("  (GPU time is not included; on WebGL pages compare runs at different sizes, e.g. --frames 2560x1440@2)");
  await p.context().close();
}

await load("Desktop 1440x900", size("1440x900@1"), false);
if (!flags["no-phone"]) await load("Phone 390x844, 4x slower CPU, slow 4G", size("390x844@3"), true);
await frames(size(flags.frames || "1440x900@1"));
await b.close(); process.exit(0);
