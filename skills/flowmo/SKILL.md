---
name: flowmo
description: Design, build or redesign an impressive website or landing page in any web stack (Next.js, React, Vite, Vue/Nuxt, Svelte/SvelteKit, Astro, plain HTML). Covers art direction and a design plan, scroll storytelling and motion (CSS scroll-driven animations, View Transitions, GSAP/ScrollTrigger, Lenis), WebGL/three.js scenes that follow the page, separate layouts per screen class, honest copy, accessibility, performance budgets, and a verify loop that screenshots every viewport and measures LCP/CLS/TBT/frame time. Use whenever the user wants a new site, a redesign, a "wow"/award-level/immersive/3D/creative website, a hero or section redesigned, a site that "looks cheap/generic/AI-made" fixed, or a pre-launch audit and optimization of a site.
---

# flowmo

flowmo builds websites people remember and that still load fast, read well and work for everyone. It works the way a small studio does: understand the subject, commit to one idea, build the most important moment first, then look at real screenshots and real numbers on every screen size until it is right.

The scripts in `scripts/` and the files in `references/` and `assets/` sit beside this file. Use the base directory printed when this skill loads to build their absolute paths.

| Read | When |
|---|---|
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
| `assets/stage.ts` | Starting point for one WebGL canvas behind the page whose objects follow DOM elements |

## Modes

- **New site**: steps 1 to 8.
- **Redesign**: read `references/redesign.md` first, then steps 1 to 8. Keep what works and what the user already approved.
- **One section**: steps 1, 2 (for that section only, within the existing direction), 4, 6, 7.
- **Audit**: steps 6 and 7 on the current site, change no files, report ranked problems with evidence and fixes.
- **Polish / optimize before launch**: step 7, fix only invisible problems (speed, layout shift, accessibility, metadata, errors), then step 8 with numbers before and after.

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

Show the plan to the user before building when the work is large (a new site, a redesign, a new 3D idea). Show it as words plus, when useful, a quick static mock or a screenshot. One clear proposal beats a menu of five.

### 3. Architecture
Follow `references/stacks.md`. Decide:
- what is server-rendered or static HTML (all content, always);
- what is a client island (interaction, motion, canvas);
- one content module holding all copy, links and data, so text is edited in one place;
- whether WebGL earns its place (it should carry meaning, not decoration). If yes, use one fixed canvas behind the page (`assets/stage.ts`), never one canvas per section.

Add dependencies only when they pay for themselves. Prefer the platform: CSS scroll-driven animations, View Transitions, `<dialog>`, popover, container queries.

### 4. Build the most important moment first
Usually the hero. Make it excellent at desktop and phone before touching the next section; it sets the bar for everything else. Then build the remaining sections in reading order. After each section, take screenshots (step 6) and fix what you see before moving on.

### 5. Per-screen pass
Follow `references/responsive.md`. Each screen class gets its own composition, not a squeezed desktop: phone portrait, phone landscape, tablet, laptop, large desktop, ultrawide. Touch replaces hover. Check text never sits on a busy part of a scene.

### 6. Look
Run `scripts/shoot.mjs` (see `references/verify.md`) and open every image it writes. Look for: clipped or overlapping text, low contrast over imagery, empty or crowded areas, things that look different from the plan, seams or hard edges in 3D, broken states while loading, layout shift. Fix, shoot again. For a second opinion before showing the user, give the contact sheets and the plan to the `flowmo-critic` agent. Never report visual work as done without having looked at it.

### 7. Measure
Run `scripts/check.mjs` and `scripts/perf.mjs` against a production build, not the dev server. Meet `references/accessibility.md` and the budgets in `references/performance.md`. When something is slow, profile (`perf.mjs --profile`) and fix the cause; do not guess.

### 8. Hand over
Report: what was built, screenshots looked at, numbers (LCP, CLS, TBT, longest task, frame time, JS size), accessibility result, and anything not done or not verified. Commit or deploy only when the user asks.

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
