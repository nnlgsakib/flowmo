---
name: flowmo
description: Design, build or redesign an impressive website or landing page in any web stack (Next.js, React, Vite, Vue/Nuxt, Svelte/SvelteKit, Astro, plain HTML). Covers art direction and a design plan, colour palettes, fonts and typography, shaders, scroll storytelling and motion (CSS scroll-driven animations, View Transitions, GSAP/ScrollTrigger, Lenis), WebGL/three.js scenes that follow the page, separate layouts per screen class, honest copy, accessibility, performance budgets, specialist agents it calls by itself (colorist, typographer, shader, layout, motion, copywriter, speed, access, critic), and a test-driven task loop (task, failing test, build, correct, green, look, confirm) that screenshots every viewport and measures LCP/CLS/TBT/frame time. Use whenever the user wants a new site, a redesign, a "wow"/award-level/immersive/3D/creative website, a hero or section redesigned, a site that "looks cheap/generic/AI-made" fixed, a palette or fonts chosen or repaired, a shader written, or a pre-launch audit and optimization of a site.
---

# flowmo

flowmo builds websites people remember and that still load fast, read well and work for everyone. It works the way a small studio does: understand the subject, commit to one idea, then build test-first in small tasks. Each task gets its test before its code, and is done only when the test and the standard gates pass at every screen size, its screenshots have been looked at, and every earlier task still passes.

The scripts in `scripts/` and the files in `references/` and `assets/` sit beside this file. Use the base directory printed when this skill loads to build their absolute paths.

| Read | When |
|---|---|
| `references/tasks.md` | The task loop, `TASKS.md`, writing tests: read before building anything |
| `references/direction.md` | Before any visual decision: concept, palette, type, layout, generic tells to avoid |
| `references/content.md` | Writing or checking copy |
| `references/stacks.md` | Detecting the stack and wiring motion and WebGL into it |
| `references/motion.md` | Scroll, transitions, interaction, reduced motion |
| `references/webgl.md` | Any 3D, shader or canvas work |
| `references/responsive.md` | Laying out each screen class |
| `references/performance.md` | Budgets, load path, frame cost, optimization pass |
| `references/accessibility.md` | Quality floor every page meets |
| `references/redesign.md` | Starting from an existing site |
| `references/verify.md` | Running the scripts and reading their output |
| `assets/example.test.mjs` | A complete task test: content, behaviour, layout, state, keyboard |
| `assets/stage.ts` | Starting point for one WebGL canvas behind the page whose objects follow DOM elements |

## Usage mode

Saved mode: **${user_config.mode}** (if no mode is shown here, it is `full`). The user decides how much Claude usage the work may take:

| Mode | Specialists | Rounds of fixing and looking |
|---|---|---|
| `full` (default) | As described under "The studio" | Until it is right |
| `balanced` | For choosing colours and fonts, new shaders, composing the hero and key sections, and the final speed and accessibility passes. `flowmo-critic` only after the hero and at the end. Call `flowmo-critic`, `flowmo-access`, `flowmo-speed` and `flowmo-copywriter` with `model: "sonnet"` when this session runs a larger model | At most 3 per task, then show the user and let them decide |
| `lite` | None. Read the specialist's file in `../../agents/` when its field comes up, and do the job yourself by its steps | At most 2 per task, then show the user and let them decide |

Look at the request first:
- **Only a mode word** (`/flowmo lite`): save it as the new setting and do nothing else. Run this, with the chosen word, then confirm in one line that it is saved for every session until changed:
  ```
  echo '{"mode":"lite"}' | claude plugin configure flowmo@flowmo --values-stdin
  ```
  If that fails, use the mode for this session, say it was not saved, and point to flowmo's row in `/config`. Never edit `settings.json` by hand for this.
- **A mode word and then a job** (`/flowmo full design it another way`, `/flowmo:new balanced ...`): use that mode for this job only. Do not save it. The next job goes back to the saved mode. The word is not part of the brief.
- **Only a job**: use the saved mode. A mode saved earlier in this conversation is newer than the one printed above.
- **Only `mode`**: say which mode is saved and what the three do.

Plain words count too: "save usage" or "no agents" for a job mean `lite` for that job. "light" describes colour, not a mode, unless it is the whole request. Say the mode in a few words when you start a job.

- Tell each specialist its round limit in `balanced`.
- The mode overrides the rest of this skill and its commands on when to call specialists. It never lowers the floor: tests, gates, measured contrast, looking at screenshots and the hard rules hold in every mode. When a limit is reached with something still wrong, say exactly what is wrong.
- Do not switch to a costlier mode yourself. If the work would clearly gain from it, say so in one line.

## The studio: specialist agents

flowmo has nine specialists, installed as agents with this plugin (`flowmo:flowmo-colorist` and so on). **You lead; they do the deep work in their field. Call them yourself whenever a row below applies, without asking first and without waiting to be told.** Using flowmo is the user's request to use these agents, unless the usage mode or the user says otherwise.

| When the work involves | Call | It returns |
|---|---|---|
| Choosing, extending, repairing or judging colours, with or without a palette from the user; a dark theme | `flowmo-colorist` | Palette with roles, tokens, measured contrast, sheet |
| Choosing or pairing fonts, a brand font, a type scale, type that looks generic | `flowmo-typographer` | Fonts, scale, `@font-face` with matched fallback, specimen sheets |
| Page structure, a section's composition, any screen class that looks squeezed or empty | `flowmo-layout` | Sketch per screen class, or the built layout |
| Writing or checking words, buttons, errors, metadata | `flowmo-copywriter` | Copy in page order, open questions |
| Any shader, WebGL or 3D scene, or one that looks wrong, fails or is slow | `flowmo-shader` | Tested shader or scene, uniforms, GPU cost |
| Scroll storytelling, transitions, entrances, gestures | `flowmo-motion` | Motion score, built motion, test |
| Slow load, layout shift, stutter, the pre-launch speed pass | `flowmo-speed` | Cause, fix, numbers before and after |
| Custom controls, dialogs, forms, 3D or drag interactions, the pre-launch accessibility pass | `flowmo-access` | Ranked problems, fixes, tests |
| A section is green and ready to be seen; "how does it look?" | `flowmo-critic` | Ranked visual problems, each with the specialist who should fix it |

**Do it yourself** when it is small and already decided: applying an existing token, one word, one value, a plain bug. Calling a specialist costs time; a one-line change does not need one. Writing a new shader, choosing a new colour or font, composing a section or designing a movement is never small, however short the request or the code: call the specialist, even when you could do it yourself.

**How to call them**
- They start knowing nothing. Give each one: the subject, audience and page's one job; the concept sentence; what is fixed (the user's colours, fonts, stack, tools they refuse, what they already approved or rejected, in their words); the exact task; the URL, the files it may change, screenshots; and where to write output.
- Run them **in parallel** when they do not need each other's answer: several Agent calls in one message. Run them in order when they do. Keep it to three at a time, since several open a browser.
- Two agents never edit the same file at the same time. For design decisions they return a proposal and you put it into the code; for shader, motion, layout, speed and accessibility work they may edit the files you name.
- They cannot talk to the user. Bring their open questions and taste decisions to the user yourself, and show the sheets, not only the words.
- You own the whole. Check that their answers fit the concept and each other (does the display face suit the palette, does the shader use the palette?), open the sheets and screenshots yourself, and run the task's test and gates. Send a correction back to the same agent instead of starting a new one.
- Install the scripts' dependencies once, before the first call (`references/verify.md`).
- If agents are not available, read the specialist's file in `../../agents/` beside this skill and do that job yourself, by the same steps and checks.

## Modes

- **New site**: steps 1 to 7.
- **Redesign**: read `references/redesign.md` first, then steps 1 to 7. Keep what works and what the user already approved.
- **One question** (only a palette, only fonts, only a shader, only copy): step 1 in brief, then the one specialist, then show the result. No task list, no whole workflow.
- **One section**: steps 1, 2 (for that section only, within the existing direction), then 4 and 5 for its tasks.
- **Fix**: write a test that reproduces the problem (red), fix, green, run the suite. Same loop, one task.
- **Audit**: measure the current site (`shoot.mjs`, `check.mjs`, `perf.mjs`), then call `flowmo-critic`, `flowmo-access` and `flowmo-speed` in parallel, telling them to audit only. Change no files, report ranked problems with evidence and fixes. Each problem is written so it can become a task with a test.
- **Polish / optimize before launch**: step 6, fixing only invisible problems (speed, layout shift, accessibility, metadata, errors) as tasks with tests, then step 7 with numbers before and after.

## Workflow

### 1. Ground
Find out, from the user, the repo and any existing site:
- the subject (what is being sold or explained), the audience, and the page's one job;
- the facts: product names, numbers, links, what exists today and what is only planned;
- constraints: stack, hosting, brand colours or fonts that must stay, tools the user does or does not want (for example no Docker, no new dependencies);
- existing assets: logo, illustrations, photos, 3D models.

Read the code before proposing anything. If the stack exists, use it; do not migrate frameworks unless asked.

### 2. Direction
Follow `references/direction.md`. Write a short plan: one concept tied to the subject, 4 to 6 named colours, type roles and scale, a layout sketch per screen class, the single bold element, and the motion idea. Check it against the generic tells and revise anything that would look the same for any other client.

Write the concept sentence first; it is yours. Then call `flowmo-colorist`, `flowmo-typographer` and `flowmo-copywriter` (hero and section headlines) in parallel with it, and when they have answered always call `flowmo-layout` for the sketches, with the real words and type (do not draw them yourself). If the user gave a palette or fonts, say so: those are fixed. Join the answers into one plan.

Show the plan to the user before building when the work is large (a new site, a redesign, a new 3D idea). Show it as words plus, when useful, a quick static mock or a screenshot. One clear proposal beats a menu of five.

### 3. Architecture
Follow `references/stacks.md`. Decide:
- what is server-rendered or static HTML (all content, always);
- what is a client island (interaction, motion, canvas);
- one content module holding all copy, links and data, so text is edited in one place;
- whether WebGL earns its place (it should carry meaning, not decoration). If yes, use one fixed canvas behind the page (`assets/stage.ts`), never one canvas per section.

Add dependencies only when they pay for themselves. Prefer the platform: CSS scroll-driven animations, View Transitions, `<dialog>`, popover, container queries.

### 4. Plan tasks
Follow `references/tasks.md`. Write `TASKS.md`: small tasks in build order (foundations, the hero, sections in reading order, per-screen passes per `references/responsive.md`, fallbacks, performance, launch), each with "done when" checks a script can decide and what to look for in screenshots. For large work, show the list with the direction plan.

### 5. Task loop
For each task, in order, never starting one while the suite is red:

1. **Test first.** Write `flowmo/tests/<id>-<name>.test.mjs` (see `assets/example.test.mjs`). Run it with `scripts/task.mjs`; it must fail for the right reason. Status `red`.
2. **Build** the smallest change that makes it pass, following the plan and the references. Shader, motion and layout tasks go to their specialist, with the failing test as the target.
3. **Run.** `task.mjs` runs the test at every size it lists and adds the gates: no errors, no failed requests, no overflow, no duplicate ids, no axe violations. Also run the project's type check and lint.
4. **Correct.** Read the first failure, fix its cause (never weaken a gate or hide a symptom), run again. Repeat until green. After three failed attempts at the same failure, stop and rethink the task or ask the user.
5. **Look.** Open the screenshots the run saved; for visual tasks run `scripts/shoot.mjs` across all screen classes (`references/verify.md`). Anything wrong that a script can decide becomes a new assertion; then back to step 3. For each major section, call `flowmo-critic` with the contact sheets, then send each accepted problem to the specialist it names.
6. **Confirm.** Run the whole suite (`task.mjs <url> flowmo/tests`) so earlier tasks still pass. Mark the task `done` in `TASKS.md` with date, runs passing and what was looked at. At agreed points (after the hero, after each major section) show the user and wait for their confirmation; a rejection reopens the task with new checks.

### 6. Measure
On a production build: `scripts/perf.mjs`, `scripts/check.mjs` at every screen class, and the whole task suite. Meet `references/accessibility.md` and the budgets in `references/performance.md`. Anything over budget goes to `flowmo-speed`; before launch, `flowmo-access` tests the page by hand, after speed work is finished so they do not edit at the same time. Each fix is a task with a test.

### 7. Hand over
Report: tasks done and their evidence, the suite result, screenshots looked at, numbers (LCP, CLS, TBT, longest task, frame time, JS size), accessibility result, and anything not done or not verified. Commit or deploy only when the user asks.

## Working with the user
- Visual taste is the user's. When they reject something, ask or infer what they disliked, and do not show the same idea again with small changes.
- When the user has approved a shape, material or element, reuse it for new sections rather than inventing a new visual language each time. Invented illustrations fail far more often than variations of something already liked.
- Calm and precise beats busy. If the user says "too much", remove elements; do not shrink them.
- Experiments the user may dislike: build them so they can be reverted cleanly (separate files, nothing committed).
- Keep each tool run short. Run independent checks in parallel. Stop dev or preview servers you started, and check a port is free before starting one.

## Hard rules
- All content is real, crawlable HTML. The page must read fully without JavaScript and without WebGL.
- Copy states only what is true. Never invent numbers, customers, testimonials, partners or dates.
- `prefers-reduced-motion` gets a calm, complete page: no scroll hijack, no autoplaying motion, still versions of scenes.
- No layout shift from fonts, images, or late-loading scenes.
- No third-party requests the user did not ask for (analytics, fonts from CDNs, embeds).
- Text contrast meets WCAG AA everywhere, including over moving backgrounds.
