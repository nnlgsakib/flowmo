# WebGL

3D earns its place when it carries the site's idea: the product, a process, a number, a material. A spinning abstract blob behind a headline does not.

## Architecture: one stage
- **One fixed, transparent canvas** behind the page (`position: fixed; inset: 0; pointer-events: none; z-index: -1`). Never one canvas per section: each WebGL context costs memory and startup time, and browsers cap the number of contexts.
- **Objects follow DOM slots.** Each 3D object belongs to an empty element in the page (`<div data-slot="hero">`). Every frame, the stage reads the slot's `getBoundingClientRect()` and places the object at its centre and size. Layout, responsiveness and scroll then come from CSS for free. Use an orthographic camera, or a perspective camera where one unit equals one CSS pixel at z = 0.
- **Render only when something is visible.** Skip the draw when no slot is in the viewport and nothing is animating. Stop the loop when the tab is hidden.
- **Panels above the canvas need transparent backgrounds** where the 3D should show through; a solid panel background silently hides it.
- Start from `assets/stage.ts` (framework-neutral, plain three.js).

## Startup without freezing the page
Measured on real sites, startup costs come from four places. Remove each:
1. **Feature detection.** Do not create a throwaway WebGL context to test support (that alone can take half a second). Check `"WebGL2RenderingContext" in window`, then create the real renderer in `try/catch` and fall back to the flat page if it throws.
2. **Shader compile.** Call `renderer.compileAsync(scene, camera)` before the first frame (uses `KHR_parallel_shader_compile`), and start the loop only after it resolves.
3. **Long synchronous setup.** Split construction into steps with `await new Promise(r => setTimeout(r, 0))` between them (context, environment map, meshes, textures) so input stays responsive.
4. **Baked data.** Precompute textures (distance fields, noise, gradients) with cheap maths: compare squared distances and take one square root at the end, use typed arrays, bake once and cache. Ship large bakes as files instead of computing them.

Load the whole stage with a dynamic `import()` after first paint so three.js is never in the first-load JavaScript. Set `html[data-ready]` when the scene runs and `html[data-flat]` when there is no WebGL; style both states.

## Frame budget
- Target under 8 ms of GPU and CPU work per frame on a laptop so 120 Hz screens stay smooth; never over 16 ms.
- **Adaptive resolution**: start at `min(devicePixelRatio, 2)`. If frames run slow for a while, step the pixel ratio down; step back up when there is headroom. Large screens (4K, ultrawide) almost always need a lower ratio.
- Prefer one full-screen or per-object shader plane with signed distance functions over heavy geometry for glassy, liquid or abstract shapes. Prefer instancing (`InstancedMesh`) for many similar objects.
- Avoid real-time shadows and post-processing chains unless they are the idea. Bake lighting into an environment map (`PMREMGenerator` from a small procedural scene) instead.
- No allocation inside the frame loop (reuse vectors, matrices, arrays).
- Dispose geometries, materials, textures and the renderer on unmount.

## Looking good
- **Materials**: `MeshPhysicalMaterial` with transmission, clearcoat, iridescence or sheen covers glass, lacquer and silk; for full control write a `ShaderMaterial`. Tone mapping (`ACESFilmicToneMapping` or `AgXToneMapping`) and an environment map do most of the work of looking expensive.
- **Edges**: fade a shader plane's output to zero well before its edge (`smoothstep` on the distance to the edge) or a visible rectangle appears where the plane ends.
- **Colour consistency**: share one colour ramp (a GLSL function or uniform array) across all objects, matching the CSS palette.
- **Text in 3D**: bake it into a texture from a 2D canvas or use SDF text (troika-three-text) so it stays sharp; keep the same words in the DOM for accessibility.
- **Light falloff and depth**: subtle fresnel rims and depth fog separate objects from the page without outlines.

## Fallbacks
- No WebGL: an SVG, image or CSS version of each scene, carrying the same information, shown via `[data-flat]`.
- Reduced motion: render one composed still frame per scene and stop the loop.
- Context loss: listen for `webglcontextlost`, stop the loop, and either restore or switch to the flat page.

## WebGPU
three.js ships `WebGPURenderer` with TSL (node-based shaders) and a WebGL 2 fallback. Use it when compute shaders or very large particle counts are central to the idea; otherwise the WebGL 2 renderer is smaller and more predictable.

## Checking
- Screenshot each scene on desktop and phone with GPU enabled (`scripts/shoot.mjs`); look for seams, aliasing, washed-out colour, and objects overlapping text.
- Measure frame time with `scripts/perf.mjs` at 1440 px and at a 4K-class size.
- Run once with WebGL disabled (`scripts/check.mjs --no-webgl`) and once with reduced motion.
