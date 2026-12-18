# Performance

An impressive site that loads slowly is not impressive. Measure on a production build, change one thing, measure again.

## Budgets
Measured by `scripts/perf.mjs` (desktop, and phone with 4x CPU slowdown and a slow network):

| Metric | Target |
|---|---|
| LCP | under 1.5 s desktop, under 2.5 s throttled phone |
| CLS | under 0.05 (aim for 0) |
| TBT (sum of long-task time over 50 ms) | under 200 ms desktop, under 600 ms throttled phone |
| Longest task | under 250 ms |
| First-load JS before the stage | under 150 KB gzip |
| Whole page transfer | under 1 MB for a marketing page, excluding video |
| Frame time while scrolling | under 8 ms average at 1440 px, under 16 ms p95 everywhere |
| Fonts | 2 to 4 woff2 files, subset, preloaded only if above the fold |

Report numbers before and after any optimization.

## Load path
1. HTML arrives complete (static or server-rendered); the largest content element is text or an optimized image, not a canvas.
2. CSS is small and in the head; fonts are self-hosted with `font-display: swap` and a metric-matched fallback (`size-adjust`, `ascent-override`) so swapping does not move text.
3. JavaScript for interaction hydrates as islands; heavy libraries (three, GSAP plugins, video players) load with dynamic `import()` after first paint or when their section approaches (`IntersectionObserver` with a generous `rootMargin`).
4. Images and video below the fold are lazy; the hero image (if any) has `fetchpriority="high"`.
5. No layout shift when late things arrive: reserve space with `aspect-ratio`, fixed slot heights, or overlays.

## Finding the cause
- `perf.mjs --profile` prints the functions with the most self time during load. Read them before changing code.
- Large chunks: inspect the build output; confirm heavy libraries are in lazy chunks, not the first-load bundle. Import only what you use from icon and utility libraries.
- Long tasks at startup in WebGL sites usually come from: a test WebGL context, synchronous shader compile, large synchronous bakes, environment map generation. See `webgl.md` for fixes.
- Slow frames: check pixel ratio on large screens, overdraw from many full-screen planes, allocation in the loop, layout reads (`getBoundingClientRect`) mixed with style writes in the same frame (read all, then write all).

## Safe optimizations (no visual change)
- Compress and resize images; serve AVIF/WebP; correct `sizes`.
- Subset fonts to the characters used; drop unused weights.
- Move heavy code behind dynamic imports; remove unused dependencies.
- Pause rAF loops, videos and observers when off-screen or the tab is hidden.
- Cache headers: hashed static assets `Cache-Control: public, max-age=31536000, immutable`; HTML short or revalidated. Depends on the host; tell the user what to set if the host is unknown.
- Pre-render static routes; confirm in the build output.
- `content-visibility: auto` with `contain-intrinsic-size` on long, below-the-fold sections that have no scroll-linked effects.

Never trade away visible quality for a number without asking the user.
