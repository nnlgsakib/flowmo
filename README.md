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
| Nine specialist agents | Called automatically by the skill when their field comes up (see below) |
| `scripts/palette.mjs` | Contrast of every colour pair with the nearest passing colour, colour-blind safety, and a sheet |
| `scripts/type.mjs` | Your real words set in each font option, with licence, size, missing characters and a no-shift fallback |
| `scripts/shader.mjs` | Compiles a fragment shader in a real browser, draws it over time, checks its edges and alpha, measures GPU cost |
| Commands | `/flowmo:new`, `/flowmo:redesign`, `/flowmo:task`, `/flowmo:audit`, `/flowmo:polish` |

## The studio

You talk to flowmo; it calls the right specialist by itself, several at once when their work is independent, and joins the results.

| Agent | What it does |
|---|---|
| `flowmo-colorist` | Finds a palette from your description, or works with the colours you give it: roles, missing tones, dark theme, proven contrast |
| `flowmo-typographer` | Finds and pairs fonts, sets your real headline in them, checks licence, size and languages, returns ready CSS |
| `flowmo-shader` | Writes and fixes GLSL, three.js and TSL shaders: glass, liquid, light, particles; compiled, looked at and timed |
| `flowmo-layout` | Composes each screen class as its own page |
| `flowmo-motion` | Scroll stories, transitions, gestures, reduced motion |
| `flowmo-copywriter` | Headlines, text, buttons, errors and metadata from real facts only |
| `flowmo-speed` | Finds and fixes what makes the site slow, without changing the look |
| `flowmo-access` | Keyboard, screen-reader structure, zoom, contrast and forms, beyond what a checker finds |
| `flowmo-critic` | Reviews screenshots and returns ranked fixes, each addressed to the specialist who should make it |

Your colours and fonts are treated as fixed: the specialists add what is missing and tell you what does not read well, and you decide.

### Choose how much usage it takes

Set it once. It is saved in your Claude Code settings and stays for every session:

```
/flowmo lite
```

| Mode | What it does |
|---|---|
| `full` (default) | The whole team, and as many rounds as the work needs |
| `balanced` | Specialists for the decisions that matter most, at most 3 rounds per task, a smaller model for review jobs |
| `lite` | No specialists, at most 2 rounds per task |

Need another mode for one job? Put the word before it. The saved mode does not change:

```
/flowmo full design the hero in a different way
/flowmo:new balanced a site for our coffee roastery
```

`/flowmo mode` shows the saved mode. You can also pick it in `/config`, or while installing: `claude plugin install flowmo@flowmo --config mode=lite`. Tests, accessibility gates and screenshot checks run in every mode.

## Install

In Claude Code:

```
/plugin marketplace add nnlgsakib/flowmo
/plugin install flowmo@flowmo
```

flowmo needs Claude Code 2.1.271 or newer. The scripts need Node 18 or newer and Chrome, Edge or Playwright's Chromium. flowmo installs their two dependencies (`playwright-core`, `axe-core`) the first time it needs them:

```bash
npm install --prefix <plugin folder>/skills/flowmo/scripts
```

## Use

Ask in your own words, or use a command:

```
/flowmo suggest a palette for a quiet mountain hotel, dark theme too
/flowmo our brand colours are #0b7a5c and #f2c14e, build the full palette around them
/flowmo write a thick glass shader for the hero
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
node skills/flowmo/scripts/palette.mjs palette.json
node skills/flowmo/scripts/type.mjs type.json
node skills/flowmo/scripts/shader.mjs glass.frag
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
