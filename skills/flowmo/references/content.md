# Content

Words are part of the design. Each element does one job, says it plainly, and is true.

## Gather before writing
Collect the facts in one place (a content module in the code: `content.ts`, `content.json`, CMS): names, numbers, links, products, dates, legal lines. Mark each as live, planned or unknown. Ask the user for anything unknown; do not fill gaps with invention.

When redesigning, compare the old copy against the source of truth (product docs, code, contracts, pricing). Old sites often claim things that are no longer or never were true. Follow the source of truth and tell the user what you changed and why.

## Voice
- Write from the visitor's side: what they can do, what they get, what it costs.
- Plain verbs, active voice, sentence case. No filler, no hype words ("revolutionary", "seamless", "next-gen", "unlock").
- Name things by what users understand, not how they are built.
- A button says what happens: "Open wallet", "Add network", "Download the report". The same action keeps the same name everywhere.
- Numbers carry units and context: "2 seconds per block", not "2s".
- One idea per sentence. Short paragraphs. Headlines that make a claim, not a label.

## Honesty
- No invented metrics, logos, testimonials, team members, awards or dates.
- Planned features are labelled as planned. Estimates are labelled as estimates.
- Legal and risk lines stay readable, not hidden in grey 10 px text.
- Live data shows a clear state when it cannot load ("Testnet unreachable, last seen block 251,821"), never a fake number.

## Empty, error and loading states
Each one tells the visitor what happened and what to do next, in the site's voice. Errors do not apologise and are never vague.

## Metadata
Per page: `<title>` (what it is and who for), meta description (one honest sentence), `lang`, canonical URL, Open Graph and Twitter image (generated from real brand assets), favicon and icon set, `robots` and sitemap when there are several pages. Structured data (JSON-LD `Organization`, `Product`, `FAQPage`) only when the content truly matches the type.
