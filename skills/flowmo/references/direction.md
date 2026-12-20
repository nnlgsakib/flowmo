# Direction

A site is memorable when one idea, taken from the subject itself, runs through everything: the hero, the transitions, the way numbers are shown, the material things are made of. Everything else stays quiet so that idea can be seen.

## 1. Find the idea
Look in the subject's own world before reaching for web conventions:
- **What does the product physically or conceptually do?** A payments chain moves value; a bakery transforms dough; a security tool closes doors.
- **Its materials and vocabulary.** Glass, paper, water, metal, thread, light, maps, instruments, receipts, blueprints.
- **Its real data.** Live numbers, a real process, a real sequence (a roadmap, a pipeline, a lifecycle) can become the interaction.
- **Its existing identity.** The logo's shape, the brand colours, the name's meaning.

Write the idea in one sentence: "The page is X; scrolling does Y; the visitor can Z." If it needs a paragraph, it is two ideas.

A good idea:
- explains something true about the subject while it delights (the supply chart is the 3D object, the validator set is the ring of beads);
- survives being built at phone size;
- can be done well in the time available. A modest idea executed perfectly beats an ambitious one half-done.

## 2. Token plan
Write it down before code. `flowmo-colorist`, `flowmo-typographer` and `flowmo-layout` work out the values and prove them; this is what the plan must hold:

- **Colour**: 4 to 6 named values with roles (ground, surface, text, muted text, accent, one alert colour if the content has warnings). Take them from the brand if one exists. Use OKLCH in CSS so tints and states stay even (`oklch(0.72 0.15 160)`, `color-mix()`, relative colours).
- **Type**: one or two families. If two, make them clearly different in role. Pick for the subject, not by habit. Set a scale (for example a 1.25 or 1.333 ratio) with `clamp()` for fluid sizes, line length under ~75 characters, `text-wrap: balance` for headings and `pretty` for paragraphs. Variable fonts allow motion in weight or width, used sparingly.
- **Space**: a 4 or 8 px base and a short list of steps. Section rhythm from `clamp()`.
- **Shape**: radius and line weights with meaning (a button is not shaped like a card is not shaped like a panel).
- **Motion**: two or three durations and easings, named (`--quick`, `--settle`, `--travel`).
- **Layout**: a sketch per screen class, as ASCII, with alignment rules.

## 3. Remove the generic
Before building, compare the plan with what you would produce for any similar brief. If it matches, change it. Common defaults that make a site look generated:
- near-black page with one neon accent; warm cream page with serif display and terracotta accent;
- everything in identical rounded cards with the same soft shadow; gradient blobs as decoration;
- an all-caps tracked label above every heading; numbered markers (01, 02) on content that is not a sequence;
- one highlighted word in each headline; arrows appended to every link;
- a big number with small label and gradient accent as the default hero;
- fade-and-slide-up on every section; hover lift on every card;
- monospace for small labels for no reason; middle dots joining metadata;
- icons in circles in a grid of three.

These are fine when the subject calls for them. They are a problem when they appear because they are the default.

## 4. Spend boldness once
Choose the single most memorable element (a 3D object, an interaction, a type treatment, a photograph) and give it room. Keep type, layout and colour around it disciplined. Then remove one more decoration than feels comfortable.

## 5. Structure is information
Borders, numbers, dividers, labels and colour changes should each say something about the content: a sequence, a grouping, a state. If one says nothing, remove it.

## 6. Signs the direction is working
- A screenshot of any section could only belong to this site.
- The hero says what the thing is within two seconds, without scrolling.
- Interaction teaches something about the subject.
- The page still feels complete with motion turned off.
- The user says "calm", "clear", "expensive" rather than "busy" or "cool effect".
