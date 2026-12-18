/**
 * flowmo stage: one fixed WebGL canvas behind the page. Each 3D actor sits in an empty DOM element
 * (a "slot") and follows it, so CSS does the layout and scrolling does the rest.
 *
 *   <canvas class="stage" aria-hidden="true"></canvas>      position: fixed; inset: 0; pointer-events: none; z-index: -1
 *   <div data-slot="hero" class="hero-slot"></div>          sized by CSS like any element
 *
 *   const { mount } = await import("./stage");             load after first paint, never in the first-load bundle
 *   const stage = await mount(canvas, async (s) => { s.add("hero", new Hero()); });
 *   // later: stage?.dispose()
 *
 * Framework-neutral: call mount() from useEffect, onMounted, onMount, an Astro island or a plain module script.
 * Sets html[data-ready] when the scene is drawing and html[data-flat] when WebGL is unavailable; style both.
 */
import * as THREE from "three";

export interface Actor {
  /** What gets drawn. Positioned at the slot's centre; one unit = one CSS pixel at z = 0. */
  group: THREE.Object3D;
  /** Called each frame while the slot is near the screen. Return true while something is still moving. */
  update(slot: DOMRect, t: number, dt: number, still: boolean): boolean | void;
  dispose?(): void;
}

/** Gives the page a chance to respond between expensive steps. */
export const breathe = () => new Promise<void>((ok) => setTimeout(ok, 0));

export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(30, 1, 1, 20000);
  readonly still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  private actors: { el: HTMLElement; actor: Actor }[] = [];
  private w = 0; private h = 0; private raf = 0; private last = 0; private t = 0;
  private dirty = true; private running = false; private gone = false;
  private ratio: number; private readonly maxRatio: number; private slow = 0; private fast = 0;

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.maxRatio = this.ratio = Math.min(devicePixelRatio, 2);
    this.resize();
    addEventListener("resize", this.resize);
    addEventListener("scroll", this.touch, { passive: true });
    document.addEventListener("visibilitychange", this.wake);
    canvas.addEventListener("webglcontextlost", this.lost);
  }

  /** Puts an actor in the slot `<el data-slot="name">` (or the element itself). Missing slots are skipped. */
  add(slot: string | HTMLElement, actor: Actor) {
    const el = typeof slot === "string" ? document.querySelector<HTMLElement>(`[data-slot="${slot}"]`) : slot;
    if (!el) return;
    this.actors.push({ el, actor }); this.scene.add(actor.group); this.dirty = true;
  }

  /** Compiles every shader in the background, then starts drawing. */
  async start() {
    await this.renderer.compileAsync(this.scene, this.camera).catch(() => {});
    if (this.gone) return;
    this.running = true; this.wake();
  }

  private resize = () => {
    this.w = this.canvas.clientWidth || innerWidth; this.h = this.canvas.clientHeight || innerHeight;
    this.renderer.setPixelRatio(this.ratio); this.renderer.setSize(this.w, this.h, false);
    this.camera.aspect = this.w / this.h;
    this.camera.position.set(0, 0, this.h / 2 / Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)));
    this.camera.updateProjectionMatrix(); this.dirty = true;
  };
  private touch = () => { this.dirty = true; };
  private wake = () => {
    cancelAnimationFrame(this.raf);
    if (this.running && !document.hidden) { this.last = performance.now(); this.raf = requestAnimationFrame(this.tick); }
  };
  private lost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(this.raf); this.running = false; document.documentElement.dataset.flat = ""; delete document.documentElement.dataset.ready; };

  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick);
    const dt = Math.min(0.1, (now - this.last) / 1000); this.last = now; this.t += dt;
    this.adapt(dt);
    let seen = false, moving = false;
    for (const { el, actor } of this.actors) {
      const r = el.getBoundingClientRect(), near = r.bottom > -r.height * 0.5 && r.top < this.h + r.height * 0.5 && r.width > 0;
      actor.group.visible = near;
      if (!near) continue;
      seen = true;
      actor.group.position.set(r.left + r.width / 2 - this.w / 2, this.h / 2 - (r.top + r.height / 2), 0);
      if (actor.update(r, this.t, dt, this.still)) moving = true;
    }
    // Draw only when something is on screen, and under reduced motion only when the page moved.
    if (seen && (this.dirty || (moving && !this.still))) this.renderer.render(this.scene, this.camera);
    else if (!seen && this.dirty) this.renderer.clear();
    this.dirty = !this.still && moving;
  };

  /** Lowers the pixel ratio while frames run slow, raises it again when there is headroom. */
  private adapt(dt: number) {
    if (dt > 0.022) { this.fast = 0; if (++this.slow > 30 && this.ratio > 1) { this.ratio = Math.max(1, this.ratio - 0.25); this.slow = 0; this.resize(); } }
    else if (dt < 0.012) { this.slow = 0; if (++this.fast > 240 && this.ratio < this.maxRatio) { this.ratio = Math.min(this.maxRatio, this.ratio + 0.25); this.fast = 0; this.resize(); } }
  }

  dispose() {
    this.gone = true; this.running = false; cancelAnimationFrame(this.raf);
    removeEventListener("resize", this.resize); removeEventListener("scroll", this.touch);
    document.removeEventListener("visibilitychange", this.wake);
    this.canvas.removeEventListener("webglcontextlost", this.lost);
    for (const { actor } of this.actors) actor.dispose?.();
    this.renderer.dispose();
  }
}

/**
 * Creates the stage without freezing the page: a cheap WebGL check (no throwaway context), the real
 * context in try/catch, your setup (call breathe() between heavy steps), background shader compile.
 * Returns null and sets html[data-flat] when WebGL is unavailable.
 */
export async function mount(canvas: HTMLCanvasElement, setup: (stage: Stage) => void | Promise<void>): Promise<Stage | null> {
  const root = document.documentElement, flat = () => { root.dataset.flat = ""; return null; };
  if (!("WebGL2RenderingContext" in window)) return flat();
  let stage: Stage;
  try { stage = new Stage(canvas); } catch { return flat(); }
  await breathe();
  await setup(stage);
  await stage.start();
  root.dataset.ready = "";
  return stage;
}
