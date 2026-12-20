---
description: Final polish and optimization pass before launch, without changing the design
argument-hint: "[lite|balanced|full] [URL or project folder]"
---

Use the flowmo skill for a pre-launch pass on: $ARGUMENTS

Do not change the design or remove features. First measure: production build, perf.mjs (with --profile), check.mjs at every screen class, shoot.mjs contact sheets including --reduced and --no-webgl. Turn each problem into a task in TASKS.md with a test that fails because of it, then fix only what is invisible to the eye or clearly broken: long tasks, layout shift, oversized assets, first-load JavaScript, accessibility violations, overflow, missing metadata, console errors. Measure again and report the numbers before and after, plus anything you chose not to change and why.
