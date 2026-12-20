// Compiles a fragment shader in a real browser, draws it at several moments, and checks edges, banding risk and GPU cost.
import fs from "node:fs"; import path from "node:path";
import { args, browser, deadline, esc } from "./lib.mjs";

const { url: file, flags } = args(`Usage: node shader.mjs <file.frag> [options]
  --times 0,1.5,4        moments to draw, in seconds
  --size 1440x900        size of each still
  --set "uTint=0.1,0.7,0.5;uMix=0.4"   values for your own uniforms (float, vec2, vec3, vec4)
  --ground "#f5f7f2"     page colour behind the stills
  --edges                fail when the shape is still visible at the border of its plane (cut-off edge)
  --out <dir>            default ./flowmo-out/shader

WebGL 2 (GLSL ES 3.00), premultiplied alpha, full-screen quad. #version, precision, and these are declared for you when missing:
  in vec2 vUv;  out vec4 outColor;  uniform float uTime, uScroll;  uniform vec2 uSize, uPointer;
uSize is in device pixels, uPointer and uScroll are 0 to 1. Exits 1 on a compile error or a failed check.`, true);
deadline(60);
const [w, h] = String(flags.size || "1440x900").split("x").map(Number), times = String(flags.times || "0,1.5,4").split(",").map(Number);
const set = Object.fromEntries(String(flags.set || "").split(";").filter(Boolean).map((s) => { const [k, v] = s.split("="); return [k.trim(), v.split(",").map(Number)]; }));
const numbers = [w, h, ...times, ...Object.values(set).flat()]; if (numbers.some(Number.isNaN)) { console.error("--size, --times and --set take numbers."); process.exit(2); }
let src; try { src = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n"); } catch (e) { console.error(e.message); process.exit(2); }

// Add only what the file does not declare, and remember how many lines that pushed the code down.
const has = (n) => new RegExp(`\\b(uniform|in|out)\\s[^;]*\\b${n}\\b[^;]*;`).test(src);
const head = ["#version 300 es", "precision highp float;", !has("vUv") && "in vec2 vUv;", !/^\s*(layout\s*\([^)]*\)\s*)?out\s/m.test(src) && "out vec4 outColor;",
  ...[["uTime", "float"], ["uScroll", "float"], ["uSize", "vec2"], ["uPointer", "vec2"]].map(([n, t]) => !has(n) && `uniform ${t} ${n};`)].filter(Boolean);
const body = src.replace(/^[ \t]*#version.*$/m, ""), full = head.join("\n") + "\n" + body;

const b = await browser(), p = await b.newPage({ viewport: { width: 1200, height: 600 } });
const r = await p.evaluate(async ({ full, w, h, times, set }) => {
  const canvas = document.createElement("canvas"), gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) return { fatal: "WebGL 2 is not available in this browser." };
  const compile = (type, s) => { const sh = gl.createShader(type); gl.shaderSource(sh, s); gl.compileShader(sh); return [sh, gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? "" : gl.getShaderInfoLog(sh)]; };
  const [vs] = compile(gl.VERTEX_SHADER, "#version 300 es\nout vec2 vUv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vUv=p;gl_Position=vec4(p*2.-1.,0,1);}");
  const [fs, log] = compile(gl.FRAGMENT_SHADER, full); if (log) return { log };
  const prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return { log: gl.getProgramInfoLog(prog) };
  gl.useProgram(prog);
  const at = (n) => gl.getUniformLocation(prog, n), unset = [];
  for (let i = 0; i < gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(prog, i).name; if (!(n in set) && !["uTime", "uScroll", "uSize", "uPointer"].includes(n)) unset.push(n); }
  const draw = (W, H, t, pointer = [0.5, 0.5]) => {
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } gl.viewport(0, 0, W, H);
    gl.uniform1f(at("uTime"), t); gl.uniform1f(at("uScroll"), 0.5); gl.uniform2f(at("uSize"), W, H); gl.uniform2f(at("uPointer"), ...pointer);
    for (const [k, v] of Object.entries(set)) gl[`uniform${v.length}fv`](at(k), v);
    gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const px = new Uint8Array(4), sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const stills = [], stats = [];
  for (const t of times) {
    draw(w, h, t); stills.push(canvas.toDataURL("image/png"));
    const a = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a);
    let edge = 0, over = 0, min = 255, max = 0, hash = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, A = a[i + 3], top = Math.max(a[i], a[i + 1], a[i + 2]);
      if ((x === 0 || y === 0 || x === w - 1 || y === h - 1) && A > edge) edge = A;
      if (top > A + 2) over++;
      const l = (a[i] + a[i + 1] + a[i + 2]) / 3; if (l < min) min = l; if (l > max) max = l; hash = (hash * 31 + a[i] + a[i + 1] * 3 + a[i + 2] * 7) | 0;
    }
    stats.push({ t, edge: edge / 255, over: over / (w * h), flat: max - min < 2, hash });
  }
  gl.getError(); draw(w, h, 1); const glError = gl.getError();
  // GPU time per frame: draw a batch, wait for it with a one-pixel read, take the best of three batches. Each size stops after about 4 s.
  const cost = {};
  for (const [W, H] of [[1440, 900], [3840, 2160]]) {
    draw(W, H, 0); sync(); let t0 = performance.now(); draw(W, H, 0.1); sync(); const one = performance.now() - t0, n = Math.max(1, Math.min(60, Math.round(800 / Math.max(one, 1)))); let best = Infinity;
    for (let k = 0; k < (one > 1000 ? 1 : 3); k++) { t0 = performance.now(); for (let i = 0; i < n; i++) draw(W, H, i * 0.016); sync(); best = Math.min(best, (performance.now() - t0) / n); }
    cost[`${W}x${H}`] = best; await new Promise((ok) => setTimeout(ok, 0));
  }
  const dbg = gl.getExtension("WEBGL_debug_renderer_info");
  return { stills, stats, cost, unset, glError, gpu: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : "unknown" };
}, { full, w, h, times, set });

if (r.fatal) { console.error(r.fatal); process.exit(2); }
if (r.log) {
  console.log("Does not compile:"); const lines = full.split("\n"), name = path.basename(file);
  for (const l of r.log.replace(/\0/g, "").trim().split("\n")) { const m = l.match(/^(ERROR|WARNING): \d+:(\d+): (.*)/); console.log(m ? `  ${name}:${Math.max(1, m[2] - head.length)} ${m[3]}\n      ${lines[m[2] - 1]?.trim() ?? ""}` : "  " + l); }
  process.exit(1);
}
const out = path.resolve(flags.out || "flowmo-out/shader"); fs.mkdirSync(out, { recursive: true });
const cols = Math.min(times.length, w > h ? 2 : 4), cell = Math.round(1800 / cols), base = path.join(out, path.basename(file).replace(/\.\w+$/, ""));
r.stills.forEach((s, i) => fs.writeFileSync(`${base}-${times[i]}s.png`, Buffer.from(s.split(",")[1], "base64")));
await p.setViewportSize({ width: cols * (cell + 6) + 6, height: 400 });
await p.setContent(`<body style="margin:0;background:${esc(flags.ground || "#fff")};display:grid;grid-template-columns:repeat(${cols},${cell}px);gap:6px;padding:6px;width:max-content">${r.stills.map((s) => `<img src="${s}" style="width:100%;outline:1px dashed #8888">`).join("")}</body>`);
await p.screenshot({ path: `${base}-sheet.png`, fullPage: true }); await b.close();

let failed = 0; const fail = (m) => { failed++; console.log("  FAIL " + m); };
console.log(`Compiled. ${times.length} stills at ${w}x${h}. Open the sheet: ${base}-sheet.png`);
console.log(`GPU time per frame: ${Object.entries(r.cost).map(([k, v]) => `${k} ${v.toFixed(2)} ms`).join(", ")}  (${r.gpu})`);
if (/swiftshader|llvmpipe|basic render/i.test(r.gpu)) console.log("  Software rendering: these times say nothing about a real GPU.");
console.log("Checks");
if (r.unset.length) console.log(`  NOTE uniforms left at zero (give values with --set): ${r.unset.join(", ")}`);
if (r.glError) fail(`WebGL error ${r.glError} while drawing (a --set value with the wrong number of parts?)`);
if (r.stats.every((s) => s.flat)) fail("every still is one flat colour");
if (times.length > 1 && new Set(r.stats.map((s) => s.hash)).size === 1) console.log("  NOTE all stills are identical: nothing moves with uTime");
const over = Math.max(...r.stats.map((s) => s.over)), edge = Math.max(...r.stats.map((s) => s.edge));
if (over > 0.01) fail(`${(over * 100).toFixed(0)}% of pixels have colour brighter than alpha: multiply colour by alpha, or they glow on light pages`);
if (edge > 0.02) flags.edges ? fail(`alpha reaches ${edge.toFixed(2)} at the border: fade to 0 before the edge`) : console.log(`  NOTE alpha reaches ${edge.toFixed(2)} at the border: fine for a full background; for a shape on a plane use --edges`);
if (!failed) console.log("  All checks passed.");
process.exit(failed ? 1 : 0);
