// Measures a palette: contrast of every pair, colour-blind safety, gamut; suggests the nearest passing colour; draws a sheet.
import fs from "node:fs"; import path from "node:path";
import { args, browser, deadline, json, esc } from "./lib.mjs";

const { url: file, flags } = args(`Usage: node palette.mjs <palette.json> [--out <dir>]   (default ./flowmo-out/palette)

palette.json:
{
  "colors":   { "ground": "#f5f7f2", "text": "oklch(0.25 0.03 170)", "accent": "#0b7a5c", "alert": "#b3361e" },
  "pairs":    [["text", "ground"], ["ground", "accent"], ["accent", "ground", 3]],   text on background, minimum contrast (default 4.5)
  "distinct": [["accent", "alert"]],                                                 colours that must never be confused
  "sample":   "Real headline from the page"
}
Any solid CSS colour works. Exits 1 when a check fails.`, true);
deadline(60);
const { colors = {}, pairs = [], distinct = [], sample = "The quick brown fox" } = json(file);
const bad = (m) => { console.error(m); process.exit(2); };
if (!Object.keys(colors).length) bad("No colors in the file.");
for (const n of [...pairs, ...distinct].flatMap((p) => p.slice(0, 2))) if (!(n in colors)) bad(`"${n}" is used in pairs or distinct but is not in colors.`);

// Colour maths: sRGB <-> linear <-> OKLab/OKLCH, WCAG 2 contrast, colour-blindness matrices (Machado 2009).
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), gam = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const mul = (m, v) => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
const M1 = [[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]];
const M2 = [[0.2104542553, 0.793617785, -0.0040720468], [1.9779984951, -2.428592205, 0.4505937099], [0.0259040371, 0.7827717662, -0.808675766]];
const I2 = [[1, 0.3963377774, 0.2158037573], [1, -0.1055613458, -0.0638541728], [1, -0.0894841775, -1.291485548]];
const I1 = [[4.0767416621, -3.3077115913, 0.2309699292], [-1.2684380046, 2.6097574011, -0.3413193965], [-0.0041960863, -0.7034186147, 1.707614701]];
const lab = (l) => mul(M2, mul(M1, l).map(Math.cbrt)), unlab = (o) => mul(I1, mul(I2, o).map((v) => v ** 3));
const lum = (l) => 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const inside = (l) => l.every((v) => v > -1e-4 && v < 1.0001), clamp = (v) => Math.min(1, Math.max(0, v));
const hex = (l) => "#" + l.map((v) => Math.round(gam(clamp(v)) * 255).toString(16).padStart(2, "0")).join(""), unhex = (h) => [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255));
const lch = (l) => { const [L, a, b] = lab(l), C = Math.hypot(a, b); return [L, C, C < 0.002 ? 0 : ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360]; };
/** Lightness L at the same hue, with as much of chroma C as sRGB holds. */
const make = (L, C, H) => { const r = (H * Math.PI) / 180, at = (c) => unlab([L, c * Math.cos(r), c * Math.sin(r)]); let c = C; while (c > 0 && !inside(at(c))) c -= 0.002; return at(Math.max(0, c)); };
/** The passing colour closest in lightness, still lighter or darker than the other as before, checked after rounding to hex. */
const fix = (fg, bg, min) => { const [L, C, H] = lch(fg), step = lum(fg) > lum(bg) ? 0.005 : -0.005; for (let l = L + step; l >= 0 && l <= 1; l += step) { const h = hex(make(l, C, H)); if (ratio(unhex(h), bg) >= min) return h; } };
const CVD = {
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
const apart = (a, b) => { const x = lab(a), y = lab(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };

const b = await browser({ webgl: false }), p = await b.newPage({ viewport: { width: 1200, height: 600 } });
// The browser reads the colours, so every CSS notation works. A Display P3 canvas reveals colours outside sRGB.
const read = await p.evaluate((colors) => Object.entries(colors).map(([name, css]) => {
  if (!CSS.supports("color", css)) return { name, css, invalid: true };
  const px = (colorSpace) => { const c = new OffscreenCanvas(1, 1).getContext("2d", { colorSpace }); c.fillStyle = css; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1, { colorSpace }).data]; };
  return { name, css, rgb: px("srgb"), p3: px("display-p3") };
}), colors);
const invalid = read.filter((c) => c.invalid); if (invalid.length) bad(`Not a CSS colour: ${invalid.map((c) => `${c.name} "${c.css}"`).join(", ")}`);
const clear = read.filter((c) => c.rgb[3] < 255); if (clear.length) bad(`Use solid colours (contrast of a see-through colour depends on what is behind it): ${clear.map((c) => c.name).join(", ")}`);
const P3 = [[1.2249401763, -0.2249401763, 0], [-0.0420569547, 1.0420569547, 0], [-0.0196375546, -0.0786360456, 1.0982736001]];
const C = Object.fromEntries(read.map((c) => [c.name, { lin: c.rgb.slice(0, 3).map((v) => lin(v / 255)), wide: mul(P3, c.p3.slice(0, 3).map((v) => lin(v / 255))).some((v) => v < -0.01 || v > 1.015) }]));

let failed = 0;
console.log("Colours");
for (const [n, c] of Object.entries(C)) { const [L, ch, H] = lch(c.lin); console.log(`  ${n.padEnd(14)} ${hex(c.lin)}  oklch(${L.toFixed(3)} ${ch.toFixed(3)} ${H.toFixed(0)})${c.wide ? "  outside sRGB: most screens show this hex instead" : ""}`); }
if (pairs.length) console.log("Contrast (text on background)");
const rows = pairs.map(([f, g, min = 4.5]) => {
  const r = ratio(C[f].lin, C[g].lin), ok = r >= min; let tip = "";
  if (!ok) { failed++; const a = fix(C[f].lin, C[g].lin, min), z = fix(C[g].lin, C[f].lin, min); tip = `  nearest pass: ${[a && `${f} ${a}`, z && `${g} ${z}`].filter(Boolean).join(" or ") || "none by lightness alone, change both"}`; }
  console.log(`  ${ok ? "PASS" : "FAIL"} ${f} on ${g}: ${(Math.floor(r * 100) / 100).toFixed(2)} (needs ${min})${tip}`);
  return { f, g, r: (Math.floor(r * 100) / 100).toFixed(2), ok, min };
});
if (distinct.length) console.log("Kept apart (OKLab distance; 0.10 or more is easy to tell apart)");
for (const [x, y] of distinct) {
  const d = { normal: apart(C[x].lin, C[y].lin) }; for (const [k, m] of Object.entries(CVD)) d[k] = apart(mul(m, C[x].lin).map(clamp), mul(m, C[y].lin).map(clamp));
  const weak = Object.values(d).some((v) => v < 0.1); if (weak) failed++;
  console.log(`  ${weak ? "FAIL" : "PASS"} ${x} / ${y}: ${Object.entries(d).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(", ")}${weak ? "  separate them by lightness, not only hue" : ""}`);
}

const strip = (label, m) => `<div class="s"><b>${label}</b>${Object.values(C).map((c) => `<i style="background:${hex(m ? mul(m, c.lin) : c.lin)}"></i>`).join("")}</div>`;
await p.setContent(`<style>body{margin:0;padding:24px;background:#fff;color:#111;font:14px system-ui;width:1152px}.s{display:flex;height:64px;margin-bottom:6px;align-items:center}.s b{width:130px;font-weight:500}.s i{flex:1;height:100%}.n{display:flex;margin:0 0 12px 130px}.n span{flex:1;min-width:0;padding-right:5px;overflow-wrap:anywhere;font-size:11px}.g{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:20px}.g div{padding:20px}.g h2{margin:0 0 8px;font-size:26px;line-height:1.15}.g p{margin:0;font-size:15px}</style>
${strip("normal")}<div class="n">${Object.entries(C).map(([n, c]) => `<span>${esc(n)}<br>${hex(c.lin)}</span>`).join("")}</div>${Object.entries(CVD).map(([k, m]) => strip(k, m)).join("")}
<div class="g">${rows.map((r) => `<div style="background:${hex(C[r.g].lin)};color:${hex(C[r.f].lin)}"><h2>${esc(sample)}</h2><p>${esc(r.f)} on ${esc(r.g)}, ${r.r}${r.ok ? "" : ` (fails, needs ${r.min})`}</p></div>`).join("")}</div>`);
const out = path.resolve(flags.out || "flowmo-out/palette"); fs.mkdirSync(out, { recursive: true });
const sheet = path.join(out, path.basename(file).replace(/\.json$/i, "") + ".png");
await p.screenshot({ path: sheet, fullPage: true }); await b.close();
console.log(`Sheet (open it): ${sheet}`);
process.exit(failed ? 1 : 0);
