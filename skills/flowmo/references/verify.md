# Verify

Look at the page and measure it. Visual work is not done until you have opened the screenshots; performance work is not done until you have numbers before and after.

## Setup (once per machine)
The scripts need Node 18+ and Chrome, Edge or Playwright's Chromium. Install their two dependencies next to them:

```bash
npm install --prefix "<skill dir>/scripts"
```

`<skill dir>` is the base directory printed when the flowmo skill loads. If no browser is found: `npx playwright install chromium`. Set `FLOWMO_CHANNEL=msedge` (or `chrome`) to force one.

## Servers
- **Looking** (`shoot.mjs`, `check.mjs`): the dev server is fine.
- **Measuring** (`perf.mjs`): always a production build (`next build && next start`, `vite build && vite preview`, `astro build && astro preview`, `nuxt build && nuxt preview`, any static server for plain HTML).
- Before starting a server, check the port is free. Stop servers you started when done, and only those.

## task.mjs: task tests and gates
```bash
node task.mjs http://localhost:3000 flowmo/tests/T02-hero.test.mjs   # one task
node task.mjs localhost:3000 flowmo/tests                            # the whole suite, in name order
node task.mjs localhost:3000 flowmo/tests --sizes default            # every screen class
node task.mjs localhost:3000 flowmo/tests --reduced                  # reduced motion
```
Runs each test file's assertions at each of its sizes, then the gates (page and console errors, failed requests, horizontal overflow, duplicate ids, axe violations). Prints PASS or FAIL per size with every failure, saves screenshots to `./flowmo-out/tasks`, and exits 1 when anything fails. How to write tests: `tasks.md` and `assets/example.test.mjs`.

## shoot.mjs: screenshots
```bash
node shoot.mjs http://localhost:3000                 # every screen class, stepping down the page
node shoot.mjs localhost:3000 --sizes quick          # phone and laptop only
node shoot.mjs localhost:3000 --at "#hero,#pricing"  # centre specific sections
node shoot.mjs localhost:3000 --reduced              # reduced-motion version
node shoot.mjs localhost:3000 --no-webgl             # flat fallback
```
Writes PNGs and one contact sheet per size to `./flowmo-out/shots` (change with `--out`). Open every contact sheet with the Read tool. Then open single shots where something looks wrong.

What to look for: overlapping or clipped text, text over busy imagery, an element that looks unfinished while loading, hard edges or seams in 3D, empty gaps, crowded areas, inconsistent spacing between sections, anything that differs from the plan, anything that looks generic (see `direction.md`).

## check.mjs: correctness
```bash
node check.mjs localhost:3000                       # phone and laptop
node check.mjs localhost:3000 --sizes default       # all screen classes
node check.mjs localhost:3000 --no-webgl --reduced  # fallbacks
node check.mjs localhost:3000 --allow https://cdn.example.com
```
Reports, per size: page and console errors, failed requests, requests to other origins, axe accessibility violations, horizontal overflow and the elements causing it, duplicate ids, missing metadata (title, lang, description, viewport, og:image, h1), and touch targets under 24 px on phones. Exit code 1 when anything is found. Goal: "All checks passed."

## perf.mjs: speed
```bash
node perf.mjs localhost:3000
node perf.mjs localhost:3000 --profile              # what blocks the main thread during load
node perf.mjs localhost:3000 --frames 2560x1440@2   # frame cost on a large, sharp screen
```
Reports FCP, LCP (and which element), CLS, TBT, longest task and transferred bytes by type, for desktop and for a phone with a 4x slower CPU on slow 4G, then JavaScript time per frame and slow frames while scrolling. Compare with the budgets in `performance.md`.

`--profile` lists the functions with the most self time, with `file:line:column` in the built chunk. To see what one is, read that position in the file under the build folder (for example `.next/static/chunks/`), or match the function's code to your source.

Numbers vary run to run by 10 to 20 percent. Run twice when a change is small, and compare like with like.

## palette.mjs: colours
```bash
node palette.mjs flowmo-out/palette/main.json
```
Takes named colours, the text-on-background pairs and the colours that must never be confused. Prints hex, OKLCH and WCAG contrast with the nearest passing colour for each failure, checks the pairs for three kinds of colour blindness, notices colours outside sRGB, and draws a sheet. Exit code 1 when a check fails. Input format: run it without arguments.

## type.mjs: fonts
```bash
node type.mjs flowmo-out/type/type.json
```
Sets your real words in each option (Fontsource ids or local font files) on a desktop and a phone sheet. Prints licence, size, axes, characters the font lacks, and a metric-matched fallback for `@font-face`. Downloads candidates from Fontsource to `<out>/fonts`; only font names leave the machine. Exit code 1 when characters are missing.

## shader.mjs: fragment shaders
```bash
node shader.mjs src/gl/glass.frag --times 0,1.5,4 --set "uTint=0.05,0.6,0.4" --ground "#f5f7f2" --edges
```
Compiles the shader in a real browser, reports errors by line, draws stills, checks premultiplied alpha and cut-off edges, and measures GPU time per frame at 1440x900 and 4K, with the GPU's name. A strong desktop card is many times faster than a phone, so read the numbers with that in mind.

## Interactions
For drags, holds, sliders, dialogs, menus and forms, write a short Playwright script for the case at hand: perform the action with `page.mouse`, `page.keyboard` or `locator.click()`, screenshot before and after, and assert the visible state. Use real input (mouse and keyboard events), not property setters, so the page's own handlers run. Keep each script under a minute.

## Before handing over
- The whole task suite is green on a production build, and every task in `TASKS.md` is `done` or explained.
- Contact sheets looked at for every screen class, plus reduced-motion and no-WebGL.
- `check.mjs` passes at every size.
- `perf.mjs` within budget on a production build, or the gaps explained.
- Keyboard pass: Tab through the page, open and close every overlay, use every control.
