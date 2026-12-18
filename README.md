# flowmo

A Claude Code plugin for designing, building and redesigning websites that people remember, and that still load fast, read well and work for everyone. It works in any web stack: Next.js, React, Vite, Vue and Nuxt, Svelte and SvelteKit, Astro, or plain HTML.

flowmo works the way a small design studio does: understand the subject, commit to one idea taken from it, then build **test-first in small tasks**:

```
task -> test (red) -> build -> run -> correct -> run ... -> green -> look -> confirm (whole suite) -> next task
```

Every task in `TASKS.md` gets a test before any code. It is done only when its test and the standard gates (no errors, no failed requests, no overflow, no duplicate ids, no accessibility violations) pass at every screen size, its screenshots have been looked at, and every earlier task still passes.

## What it includes

| Part | What it does |
|---|---|
| `flowmo` skill | The workflow: ground, direction, architecture, plan tasks, task loop, measure, hand over. Loads on its own when you ask for a website, a redesign or an audit |
| `references/` | The task loop and how to write tests, art direction and generic patterns to avoid, honest copy, stack wiring, motion (CSS scroll-driven animations, View Transitions, GSAP, Lenis), WebGL, responsive layouts per screen class, performance budgets, accessibility, redesigns, verification |
| `scripts/task.mjs` | Runs task tests at each screen size and adds the gates; a folder runs the whole suite as a regression check |
| `assets/example.test.mjs` | A complete task test: content, behaviour, layout, state, keyboard |
| `scripts/shoot.mjs` | Screenshots every screen class from small phone to ultrawide, down the whole page, with a contact sheet per size |
| `scripts/check.mjs` | Errors, failed and third-party requests, axe accessibility violations, horizontal overflow and its cause, duplicate ids, missing metadata, small touch targets |
| `scripts/perf.mjs` | FCP, LCP, CLS, TBT, longest task and bytes on desktop and a throttled phone, frame cost while scrolling, and a profile of what blocks the page during load |
| `assets/stage.ts` | One WebGL canvas behind the page whose 3D objects follow DOM elements: no startup freeze, adaptive resolution, draws only when visible, flat and reduced-motion fallbacks |
| `flowmo-critic` agent | An independent art director that reviews screenshots and returns ranked, concrete fixes |
| Commands | `/flowmo:new`, `/flowmo:redesign`, `/flowmo:task`, `/flowmo:audit`, `/flowmo:polish` |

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
/flowmo:task  the pricing toggle switches monthly/yearly prices, works with keyboard
/flowmo:audit http://localhost:3000
/flowmo:polish .   before we launch on Friday
```

The scripts also work on their own, against any URL:

```bash
node skills/flowmo/scripts/shoot.mjs http://localhost:3000 --sizes quick
node skills/flowmo/scripts/task.mjs http://localhost:3000 flowmo/tests
node skills/flowmo/scripts/check.mjs http://localhost:3000
node skills/flowmo/scripts/perf.mjs http://localhost:3000 --profile
```

## Principles

- One idea from the subject, carried through the whole site. Boldness spent in one place.
- All content is real HTML; the page reads without JavaScript and without WebGL.
- Copy says only what is true.
- Each screen class gets its own composition.
- Reduced motion gets a calm, complete page.
- Test first, one small task at a time; never start a task while the suite is red.
- Nothing is called done until it has passed, been looked at, and been measured.

## License

MIT
