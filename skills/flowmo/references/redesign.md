# Redesign

A redesign starts with what exists. Take inventory, keep what works, fix what is wrong, then design.

## 1. Inventory
- **Pages and sections**: list them with their purpose.
- **Content**: copy every heading, paragraph, list, link, product and legal line into a content module. Mark each item keep, rewrite, cut, or verify.
- **Assets**: logo (vector if possible), brand colours, fonts, images, illustrations, 3D models, videos. Note licences if unclear.
- **Behaviour**: forms, live data, embeds, analytics, cookie banners, integrations. Ask before removing any of these.
- **Measurements**: run `scripts/shoot.mjs`, `scripts/check.mjs` and `scripts/perf.mjs` on the current site, so the redesign can be compared with real numbers.

For a live URL with no source code, save the rendered HTML and screenshots with the scripts; read the page source for copy, metadata, colours and links.

## 2. Diagnose
Write a short list of what is wrong, each with evidence:
- facts that contradict the source of truth;
- generic patterns (see `direction.md`), confusing structure, missing information the audience needs;
- accessibility violations, layout shift, slow load, broken phone layout.

And what is right: anything the user or their audience values (a colour, a signature element, a phrase). Keep those unless the user says otherwise.

## 3. Decide scope with the user
- **Refresh**: same structure and stack, new visual layer.
- **Rebuild**: new structure and direction, same stack.
- **Replatform**: new stack. Only when the old stack blocks the goals; it is the most expensive option.

## 4. Build alongside
Work in a branch or a new directory so the old site keeps running. Keep URLs stable or add redirects. Carry over metadata, analytics (if the user wants it) and structured data.

## 5. Compare
Before handing over, show old and new side by side at phone and desktop, and the numbers before and after.
