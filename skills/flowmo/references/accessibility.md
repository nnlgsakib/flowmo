# Accessibility

The quality floor. Every page meets it without being asked, and `scripts/check.mjs` reports zero axe violations.

## Structure
- Landmarks: one `header`, `nav`, `main`, `footer`; `section`s with headings; one `h1`; headings in order.
- Real elements: `button` for actions, `a href` for navigation, `label` for every input, `dialog` for modals, lists for lists.
- Unique `id`s on the whole page. A duplicate id breaks label association and in-page links.
- `lang` on `html`; meaningful `title`; skip link to `main` when the header has many links.

## Visual
- Text contrast WCAG AA: 4.5:1 body, 3:1 large text and UI parts. Over images, video or WebGL, measure against the brightest and darkest area the text can sit on; add a scrim or move the text if needed.
- Visible focus on every interactive element (`:focus-visible` outline with enough contrast and offset). Never remove outlines without a replacement.
- Text resizes to 200% without loss; layouts survive 400% zoom (reflow at 320 CSS px).
- Do not rely on colour alone for meaning; pair it with text, shape or icon.
- Respect `prefers-color-scheme` if the site offers both themes; respect `forced-colors` (Windows high contrast) by not hiding essential borders.

## Interaction
- Everything works with keyboard alone: order follows reading order, no traps, Escape closes overlays, focus returns to the trigger.
- Touch targets at least 24 x 24 px (WCAG 2.2), 44 x 44 px preferred.
- Custom controls (sliders, tabs, toggles) use native inputs underneath or follow the ARIA pattern exactly, with keyboard support.
- Drag or hold interactions have a click or keyboard alternative.
- Content does not appear only on hover.

## Motion and media
- `prefers-reduced-motion` honoured (see `motion.md`). Nothing flashes more than three times a second.
- Autoplaying video is muted, has a pause control, and stops under reduced motion.
- Canvas and decorative 3D are `aria-hidden="true"`; the information they carry is also in the DOM as text.
- Meaningful images have `alt`; decorative ones have `alt=""`.

## Live content
- Live numbers update politely (`aria-live="polite"` on a summary, not on a ticking counter).
- Loading and error states are announced and readable.
