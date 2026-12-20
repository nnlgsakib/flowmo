// Sets the page's real words in each font option, side by side, and reports licence, file size, axes, missing characters
// and a metric-matched fallback for each font.
import fs from "node:fs"; import path from "node:path";
import { args, browser, deadline, json, esc } from "./lib.mjs";

const { url: file, flags } = args(`Usage: node type.mjs <type.json> [--out <dir>]   (default ./flowmo-out/type)

type.json:
{
  "text":    { "display": "Real headline", "body": "A real paragraph from the page.", "ui": "Open wallet  1,234.50" },
  "colors":  { "ground": "#f5f7f2", "text": "#12211c" },
  "options": [
    { "name": "A", "display": { "font": "bricolage-grotesque", "weight": 700, "size": 72, "tracking": "-0.02em", "leading": 1 },
                   "body":    { "font": "./fonts/Brand.woff2", "weight": 400, "size": 17, "leading": 1.55 } }
  ]
}
"font" is a Fontsource id (https://fontsource.org, open licences) or a font file relative to type.json.
"subset" (default "latin") and "style" ("italic") are optional. "size" is for a 1440 px screen; display text is shown
at half size on the phone sheet, or at "phone". "ui" uses the body font unless an option has its own "ui".
Fontsource files are saved under <out>/fonts so the chosen ones can be self-hosted. Exits 1 when characters are missing.`, true);
deadline(90);
const { text = {}, colors = {}, options = [] } = json(file), out = path.resolve(flags.out || "flowmo-out/type"), fontDir = path.join(out, "fonts");
const bad = (m) => { console.error(m); process.exit(2); };
if (!options.length) bad("No options in the file.");
fs.mkdirSync(fontDir, { recursive: true });

const fetchOk = async (u) => { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }).catch((e) => bad(`Cannot reach ${u}: ${e.message}`)); return r.ok ? r : null; };
const cache = new Map();
/** Finds a font and returns { path, kb, info }. */
function load(f) {
  const key = [f.font, f.subset, f.style, f.weight].join("|");
  if (!cache.has(key)) cache.set(key, (async () => {
    if (/\.(woff2?|ttf|otf)$/i.test(f.font)) {
      const p = path.resolve(path.dirname(file), f.font); if (!fs.existsSync(p)) bad(`Font file not found: ${p}`);
      return { path: p, kb: fs.statSync(p).size / 1024, info: "local file, check its licence allows web use", variable: true };
    }
    if (!/^[a-z0-9-]+$/.test(f.font)) bad(`"${f.font}" is neither a Fontsource id nor a font file.`);
    const meta = await (await fetchOk(`https://api.fontsource.org/v1/fonts/${f.font}`))?.json(); if (!meta) bad(`Fontsource has no font "${f.font}".`);
    const subset = f.subset || "latin", style = f.style || "normal", weight = f.weight || 400;
    if (!meta.subsets.includes(subset)) bad(`${meta.family} has no "${subset}" subset. It has: ${meta.subsets.join(", ")}`);
    if (!meta.styles.includes(style)) bad(`${meta.family} has no ${style} style.`);
    const axes = meta.variable ? (await (await fetchOk(`https://api.fontsource.org/v1/variable/${f.font}`))?.json())?.axes ?? {} : {}, variable = !!axes.wght;
    if (!variable && !meta.weights.includes(weight)) bad(`${meta.family} has no weight ${weight}. It has: ${meta.weights.join(", ")}`);
    const name = variable ? `${subset}-wght-${style}.woff2` : `${subset}-${weight}-${style}.woff2`, dest = path.join(fontDir, `${f.font}-${name}`);
    if (!fs.existsSync(dest)) {
      const r = await fetchOk(`https://cdn.jsdelivr.net/fontsource/fonts/${f.font}${variable ? ":vf" : ""}@latest/${name}`); if (!r) bad(`Cannot download ${f.font} ${name}`);
      fs.writeFileSync(dest, Buffer.from(await r.arrayBuffer()));
    }
    const ax = Object.entries(axes).map(([k, a]) => `${k} ${a.min}-${a.max}`).join(", ");
    return { path: dest, kb: fs.statSync(dest).size / 1024, info: `${meta.license}${ax ? `, axes ${ax}` : `, weights ${meta.weights.join(" ")}`}`, variable };
  })());
  return cache.get(key);
}

const DEF = { display: { weight: 700, size: 72, leading: 1.02, tracking: "-0.02em" }, body: { weight: 400, size: 17, leading: 1.55, tracking: "0" }, ui: { weight: 500, size: 15, leading: 1.3, tracking: "0" } };
const ROLES = ["display", "body", "ui"], faces = [], blocks = [];
await Promise.all(options.flatMap((o, i) => ROLES.map(async (role) => {
  if (!text[role]) return;
  const own = o[role] ?? (role === "ui" ? { ...o.body, size: undefined, weight: undefined } : o.body ?? o.display); if (!own?.font) bad(`Option ${o.name ?? i + 1} has no font for ${role}.`);
  const f = { ...DEF[role], ...Object.fromEntries(Object.entries(own).filter(([, v]) => v != null)) }, font = await load(f);
  faces.push({ i, option: o.name ?? String(i + 1), role, f, font, family: `o${i}${role}` });
})));
faces.sort((a, b) => a.i - b.i || ROLES.indexOf(a.role) - ROLES.indexOf(b.role));

const mime = { ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".otf": "font/otf" };
const css = faces.map((x) => `@font-face{font-family:${x.family};src:url(data:${mime[path.extname(x.font.path).toLowerCase()]};base64,${fs.readFileSync(x.font.path).toString("base64")});font-weight:${x.font.variable ? "1 1000" : x.f.weight};font-style:${x.f.style || "normal"}}`).join("\n");
const html = (phone) => `<!doctype html><meta charset="utf-8"><style>${css}
body{margin:0;background:${esc(colors.ground || "#fff")};color:${esc(colors.text || "#111")}}section{padding:${phone ? "28px 20px" : "48px 64px"};border-bottom:1px solid color-mix(in srgb,currentColor 20%,transparent)}
small{font:12px system-ui;display:block;margin-bottom:16px}.display{text-wrap:balance;max-width:${phone ? "none" : "1100px"};margin-bottom:.35em}.body{max-width:65ch;text-wrap:pretty;margin-bottom:1.2em}.display,.body,.ui{white-space:pre-line}</style>
${options.map((o, i) => `<section><small>${esc(o.name ?? i + 1)}</small>${faces.filter((x) => x.i === i).map((x) => `<div class="${x.role}" id="${x.family}" style="font-family:${x.family},serif;font-weight:${Number(x.f.weight)};font-style:${esc(x.f.style || "normal")};font-size:${phone && x.role === "display" ? x.f.phone ?? Math.round(x.f.size / 2) : x.f.size}px;line-height:${esc(x.f.leading)};letter-spacing:${esc(x.f.tracking)}">${esc(text[x.role])}</div>`).join("")}</section>`).join("")}`;

const b = await browser({ webgl: false }), sheets = []; let missing = 0;
for (const phone of [false, true]) {
  const ctx = await b.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 }, deviceScaleFactor: phone ? 2 : 1 }), p = await ctx.newPage();
  await p.setContent(html(phone)); await p.evaluate(() => document.fonts.ready);
  const f = path.join(out, `type-${phone ? "390" : "1440"}.png`); await p.screenshot({ path: f, fullPage: true }); sheets.push(f);
  if (phone) { await ctx.close(); continue; }

  // Which characters did the font itself draw? The browser reports the real font behind every glyph.
  const cdp = await ctx.newCDPSession(p); await cdp.send("DOM.enable"); await cdp.send("CSS.enable");
  const chars = faces.map((x) => [...new Set(text[x.role].replace(/\s/g, ""))]);
  await p.evaluate(([fams, chars]) => { const box = document.body.appendChild(document.createElement("div")); fams.forEach((fam, i) => chars[i].forEach((ch, k) => { const e = box.appendChild(document.createElement("div")); e.id = `c${i}-${k}`; e.style.fontFamily = `${fam},serif`; e.textContent = ch; })); }, [faces.map((x) => x.family), chars]);
  const { root } = await cdp.send("DOM.getDocument");
  for (const [i, x] of faces.entries()) {
    const lost = [];
    for (const [k, ch] of chars[i].entries()) {
      const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector: `#c${i}-${k}` });
      if ((await cdp.send("CSS.getPlatformFontsForNode", { nodeId })).fonts.some((g) => !g.isCustomFont && g.glyphCount)) lost.push(ch);
    }
    // A system font scaled to the same width and line box, so swapping to the web font moves nothing.
    const m = await p.evaluate(([id, weight, sample]) => {
      const c = document.createElement("canvas").getContext("2d"), at = (fam) => { c.font = `${weight} 200px ${fam}`; return c.measureText(sample); };
      const w = at(id), a = at("Arial"), k = w.width / a.width, pc = (v) => `${((v / 200 / k) * 100).toFixed(1)}%`;
      return { size: `${(k * 100).toFixed(1)}%`, asc: pc(w.fontBoundingBoxAscent), desc: pc(w.fontBoundingBoxDescent), lines: Math.round(document.getElementById(id).getBoundingClientRect().height / parseFloat(getComputedStyle(document.getElementById(id)).lineHeight)) };
    }, [x.family, x.f.weight, text[x.role].replace(/\s+/g, " ")]);
    if (lost.length) missing++;
    console.log(`${x.option} ${x.role}: ${x.f.font} ${x.f.weight}, ${x.font.kb.toFixed(0)} KB, ${x.font.info}; ${m.lines} line${m.lines > 1 ? "s" : ""} at 1440`);
    if (lost.length) console.log(`  MISSING characters: ${lost.join(" ")}  (another font drew them: add a subset or choose another font)`);
    console.log(`  fallback: src: local("Arial"); size-adjust: ${m.size}; ascent-override: ${m.asc}; descent-override: ${m.desc}; line-gap-override: 0%;`);
  }
  await ctx.close();
}
await b.close();
console.log("Sheets (open both):"); sheets.forEach((s) => console.log("  " + s));
process.exit(missing ? 1 : 0);
