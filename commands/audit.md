---
description: Audit a website's design, accessibility and performance with flowmo, without changing it
argument-hint: "[URL, or the command that starts the site]"
---

Use the flowmo skill in **Audit** mode for: $ARGUMENTS

Change no files. Run shoot.mjs (all screen classes, plus --reduced and --no-webgl when the site uses motion or WebGL), check.mjs, and perf.mjs on a production build if one can be started. Look at every contact sheet. Ask the flowmo-critic agent for an independent visual review of the contact sheets.

Report, ranked by impact: visual and layout problems, accessibility violations, performance against the budgets in references/performance.md, content problems (claims that look wrong, vague copy), and missing metadata. For each item, give the evidence and the fix. End with the three changes that would improve the site most.
