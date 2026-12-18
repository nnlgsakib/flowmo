# flowmo

A Claude Code plugin for designing, building and redesigning websites that people remember, and that still load fast, read well and work for everyone. It works in any web stack: Next.js, React, Vite, Vue and Nuxt, Svelte and SvelteKit, Astro, or plain HTML.

flowmo works the way a small design studio does: understand the subject, commit to one idea taken from it, build the most important moment first, then look at real screenshots and real measurements on every screen size until it is right.

## What it includes

| Part | What it does |
|---|---|
| `flowmo` skill | The workflow: ground, direction, architecture, build, per-screen pass, look, measure, hand over. Loads on its own when you ask for a website, a redesign or an audit |
| `references/` | Art direction and generic patterns to avoid, honest copy, stack wiring, motion (CSS scroll-driven animations, View Transitions, GSAP, Lenis), WebGL, responsive layouts per screen class, performance budgets, accessibility, redesigns, verification |
| `scripts/shoot.mjs` | Screenshots every screen class from small phone to ultrawide, down the whole page, with a contact sheet per size |
| `scripts/check.mjs` | Errors, failed and third-party requests, axe accessibility violations, horizontal overflow and its cause, duplicate ids, missing metadata, small touch targets |
| `scripts/perf.mjs` | FCP, LCP, CLS, TBT, longest task and bytes on desktop and a throttled phone, frame cost while scrolling, and a profile of what blocks the page during load |
| `assets/stage.ts` | One WebGL canvas behind the page whose 3D objects follow DOM elements: no startup freeze, adaptive resolution, draws only when visible, flat and reduced-motion fallbacks |
| `flowmo-critic` agent | An independent art director that reviews screenshots and returns ranked, concrete fixes |
| Commands | `/flowmo:new`, `/flowmo:redesign`, `/flowmo:audit`, `/flowmo:polish` |

## Install

In Claude Code:

```
/plugin marketplace add nnlgsakib/flowmo
/plugin install flowmo@flowmo
```

The scripts need Node 18 or newer and Chrome, Edge or Playwright's Chromium. flowmo installs their two dependencies (`playwright-core`, `axe-core`) the first time it needs them:

```bash
npm install --prefix <plugin folder>/skills/flowmo/scripts
```

## Use

Ask in your own words, or use a command:

```
/flowmo:new a site for our coffee roastery in Next.js; logo in ./brand
/flowmo:redesign https://example.com  keep the colours, the pricing page is confusing
/flowmo:audit http://localhost:3000
/flowmo:polish .   before we launch on Friday
```

The scripts also work on their own, against any URL:

```bash
node skills/flowmo/scripts/shoot.mjs http://localhost:3000 --sizes quick
node skills/flowmo/scripts/check.mjs http://localhost:3000
node skills/flowmo/scripts/perf.mjs http://localhost:3000 --profile
```

## Principles

- One idea from the subject, carried through the whole site. Boldness spent in one place.
- All content is real HTML; the page reads without JavaScript and without WebGL.
- Copy says only what is true.
- Each screen class gets its own composition.
- Reduced motion gets a calm, complete page.
- Nothing is called done until it has been looked at and measured.

## License

MIT
