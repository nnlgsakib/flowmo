# Motion

Motion explains change: where something came from, what it became, what the visitor caused. Motion that explains nothing is decoration and is cut first.

## Choose the lightest tool

| Need | Use |
|---|---|
| Hover, focus, press, open/close | CSS transitions; `@starting-style` for entry; `transition-behavior: allow-discrete` for `display` and `overlay`; `interpolate-size: allow-keywords` to animate to `auto` |
| Element animates as it scrolls into view, or with page progress | CSS scroll-driven animations: `animation-timeline: view()` or `scroll()`, with `animation-range` |
| Moving between states or pages with shared elements | View Transitions API: `document.startViewTransition()` in the same document; `@view-transition { navigation: auto; }` across pages; `view-transition-name` on the shared element |
| Pinned sections, scrubbed multi-step sequences, precise timelines | GSAP with ScrollTrigger (all plugins free) |
| Layout change animation (grid to list, card to detail) | View Transitions, or GSAP Flip |
| Physics-like UI motion in React | Motion (motion.dev) |
| Continuous 3D or shader motion | The WebGL stage's own loop (see `webgl.md`) |

Feature-detect newer CSS (`@supports (animation-timeline: view())`) and make the static fallback complete.

## Scroll storytelling
- Content sets the scroll length. Do not pin a section for longer than its idea needs; a pin that takes more than about 1.5 screens of scroll to finish feels stuck.
- Scroll should never be required to read text: text is in the DOM, visible, and in reading order even if the animation never runs.
- Scrub with a little smoothing (`scrub: 0.5` to `1`) and `ease: "none"` on the scrubbed tween; ease inside the timeline instead.
- Anchor links, the back button and keyboard scrolling must land in the right place: test them.
- Avoid scroll hijacking (snapping each wheel tick to a section). Lenis-style smoothing is acceptable; replacing native scroll behaviour is not.

## Lenis + GSAP on one loop
```js
const lenis = new Lenis();
lenis.on("scroll", ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);
```
Do not also run Lenis's own `autoRaf` or a separate rAF loop. Without GSAP, `new Lenis({ autoRaf: true })` alone is enough. Skip Lenis entirely under reduced motion and on pages with long forms.

## Interaction
- Respond within one frame: a press state, a cursor change, a ripple. Work that takes longer shows progress.
- Pointer effects (tilt, parallax, magnetic buttons) are subtle (a few degrees, a few pixels) and absent on touch.
- Every effect started by hover has a tap or focus equivalent, or is purely decorative.
- An interaction that teaches something (drag to rotate the supply, hold to finalise a block) is worth ten that only move.

## Timing
- UI feedback 120 to 200 ms; things that open or settle 250 to 450 ms; travel across the screen 500 to 900 ms.
- Ease out for things that arrive, ease in-out for things moving between two states, linear only for scrubbed or continuous motion.
- One orchestrated entrance at page load at most, short, and never hiding content the visitor came for.

## Reduced motion
Under `prefers-reduced-motion: reduce`:
- no smooth-scroll library, no pins, no parallax, no autoplaying loops;
- scenes render one still, composed frame (the most informative moment, not frame zero);
- state changes still happen, as cross-fades or instantly.
Implement it as a single flag read once at startup and passed everywhere, plus a CSS media query for CSS motion.

## Performance
Animate `transform`, `opacity`, `filter` and custom properties registered with `@property`. Never animate `width`, `height`, `top`, `left` or `box-shadow` on many elements. Use `will-change` only while animating. Batch scroll reveals (one observer, or `ScrollTrigger.batch`). Pause everything off-screen and when the tab is hidden.
