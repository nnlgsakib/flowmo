# Task loop

flowmo builds test-first, one small task at a time. Every task follows the same loop:

```
task  ->  test (fails: red)  ->  build  ->  run  ->  correct  ->  run ... ->  green  ->  look  ->  confirm  ->  next task
```

Nothing is called done because it looks done in the code. A task is done when its test and the gates pass at every size, its screenshots have been looked at, and earlier tasks still pass.

## 1. Plan the tasks
After the direction is agreed, write `TASKS.md` in the project root (or extend it). Break the work into tasks that each:
- change one thing a visitor can see or do (a section, an interaction, a fallback, a fix);
- can be built and confirmed in one sitting;
- have checks that a script can decide, plus what to look for in screenshots.

Order: foundations (tokens, fonts, layout shell, content module), the hero, then sections in reading order, then per-screen passes, fallbacks (reduced motion, no WebGL), performance, launch checks.

```markdown
# Tasks

## T01 Layout shell and tokens
- Done when:
  - [ ] header, main, footer landmarks; one h1; skip link reaches main
  - [ ] body text 16-18 px, line length under 75 characters at 1440
  - [ ] fonts self-hosted, no layout shift (CLS 0)
- Look: page background and type match the plan at 390 and 1440
- Test: flowmo/tests/T01-shell.test.mjs
- Status: todo

## T02 Hero
- Done when:
  - [ ] h1 reads "…"; primary action "…" links to …; secondary action scrolls to #how
  - [ ] scene ready within 2 s; html[data-flat] page complete without WebGL
  - [ ] hero text never overlaps the scene at 360, 390, 844x390, 1440, 3440
- Look: hero composition per screen class matches the plan
- Test: flowmo/tests/T02-hero.test.mjs
- Status: todo
```

Statuses: `todo`, `red` (test written, failing), `green` (test and gates pass), `done` (green, looked at, regression suite passes), `blocked` (with the reason).

Show the task list to the user with the direction plan for large work. They may reorder or cut tasks.

## 2. Write the test first
Create `flowmo/tests/<id>-<name>.test.mjs` (the location can follow the project's conventions). Run it before building:

```bash
node <skill dir>/scripts/task.mjs http://localhost:3000 flowmo/tests/T02-hero.test.mjs
```

It must fail, and fail for the right reason (the element does not exist yet, the text differs). A test that passes before the work exists tests nothing; tighten it. Set the task to `red`.

What to assert (see `assets/example.test.mjs`):
- **Content**: headings, key copy, link targets, numbers from the content module.
- **Behaviour**: clicks, keyboard, drags, holds, dialogs open and close, focus returns, URL hash changes. Use real input (`page.click`, `page.keyboard`, `page.mouse`), not property setters.
- **Layout**: bounding boxes (`locator.boundingBox()`): no overlap between text and scene slots, element inside the viewport, sizes within a range. Assert relations, not exact pixels.
- **States**: `html[data-ready]` or `[data-flat]`, loading and error states, reduced motion (`--reduced`).
- **Speed** where the task is about speed: read metrics in the page (PerformanceObserver) or run `perf.mjs` as the task's check.

The runner adds the **gates** to every test automatically: no page or console errors, no failed requests, no horizontal overflow, no duplicate ids, no axe violations (and touch targets with `export const gates = { small: true }`). Never weaken a gate to get green; fix the page.

Logic with no UI (a shuffle, a formatter, a data parser) gets a unit test with the project's test runner, or `node:test` and `node:assert` when there is none.

## 3. Build
Write the smallest change that makes the test pass, following the plan and the other references. Keep the dev server running.

## 4. Run and correct
Run the task's test. On failure:
1. Read the first failure fully. Gate failures name the element and the rule.
2. Find the cause in the code; fix the cause, not the symptom (do not add `overflow: hidden` to the body to hide an overflow, do not add `aria-hidden` to silence axe).
3. Run again.

Also run the project's type check, lint and (at milestones) build. They are part of green.

If the same failure survives three honest attempts, stop and re-read the task: the test may be wrong, the plan may not work at that size, or something needs the user's decision. Change the test only when the test, not the page, is wrong, and say so in the task.

## 5. Look
Green is necessary, not sufficient. Open the screenshots the runner saved (`flowmo-out/tasks/`) and, for visual tasks, run `shoot.mjs` for the full set of screen classes. Compare with the plan. Anything wrong becomes a new assertion if a script can decide it, or a note under "Look" if only an eye can.

For each major section, ask the `flowmo-critic` agent for a review of the screenshots, and send each accepted problem to the specialist it names.

## 6. Confirm
Run the whole suite, so earlier tasks still pass:

```bash
node <skill dir>/scripts/task.mjs http://localhost:3000 flowmo/tests
```

Then mark the task `done` in `TASKS.md` with a one-line record: date, runs passing, what was looked at. For example: `Status: done 2026-12-18, 10/10 runs green, looked at 390/844x390/1440/3440`.

At agreed points (after the hero, after each major section, at the end) show the user the screenshots and wait for their confirmation before moving on. Their rejection reopens the task with new checks.

## 7. Next task
Pick the next `todo`. Never start a task while the suite is red.

## Keeping the suite healthy
- Tests run against the dev server during building and against a production build before launch.
- Keep each test under a minute. Use `export const sizes` to limit sizes for tests that do not depend on layout.
- When the user changes content or design on purpose, update the affected tests in the same change.
- Commit tests with the code. They are the project's record of what was promised and proven.
