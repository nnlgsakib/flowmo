---
description: Add one task and take it through flowmo's test-first loop to done
argument-hint: "[lite|balanced|full] [what to build or fix, and how we will know it works]"
---

Use the flowmo skill's task loop (references/tasks.md) for: $ARGUMENTS

1. Add the task to TASKS.md (create the file if missing) with "done when" checks and what to look for.
2. Write its test in flowmo/tests and run it with task.mjs. Show me that it fails, and why.
3. Build the smallest change that passes. Run, correct, run, until the test and the gates are green; run the type check and lint too.
4. Look at the screenshots at every size the test covers.
5. Run the whole suite. Mark the task done with its evidence, and report: what changed, the run results, and the screenshots to look at.
