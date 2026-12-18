# Responsive

Each screen class gets its own composition. A phone page is not a desktop page made narrow; it is designed for a thumb, a tall frame and a short attention span.

## Screen classes and test sizes

| Class | Test viewport | Design for |
|---|---|---|
| Small phone | 360 x 800 | Smallest common width; nothing overflows |
| Phone portrait | 390 x 844 | Thumb zone at the bottom; one column; scene and text stacked, not overlapping |
| Phone landscape | 844 x 390 | Very short; text beside the scene; shorter pins or none |
| Tablet | 820 x 1180 | Touch, no hover; two columns where content allows |
| Laptop | 1440 x 900 | The main composition |
| Large desktop | 1920 x 1080 | More air, not bigger everything |
| Ultrawide / 4K | 3440 x 1440, 2560 x 1440 at DPR 2 | Cap line length and content width; scenes may widen; watch GPU cost |

## Rules
- **Fluid first.** Sizes, spacing and type come from `clamp()`; media and container queries change composition, not every value.
- **Container queries** (`container-type: inline-size`, `@container`) for components that appear in different column widths.
- **Viewport units**: use `svh`/`lvh`/`dvh` instead of `vh` so mobile browser bars do not cause jumps. Pin and full-screen sections use `svh`.
- **Input, not width**: `@media (hover: hover) and (pointer: fine)` for hover effects; `(pointer: coarse)` for larger targets. Touch targets at least 44 x 44 px.
- **Reading width** under ~75 characters at every size; on ultrawide, centre a content column and let only scenes go wider.
- **No horizontal overflow** at any size. Long words, URLs and numbers wrap (`overflow-wrap: anywhere` where needed).
- **Images**: `srcset`/`sizes` or the framework's image component, modern formats (AVIF, WebP), explicit `width`/`height` or `aspect-ratio`.
- **Safe areas** on phones: `env(safe-area-inset-*)` for fixed bars.
- **Navigation**: a compact menu on phones that opens as a full-height sheet (`<dialog>` or popover), reachable by thumb, closable with Escape and a visible button.

## 3D per screen class
- Frame each scene per class: camera distance, object size and position relative to text change between portrait and landscape.
- On phones, keep objects clear of the text column or place text in its own band; never let text sit over the busiest part of a scene.
- Lower pixel ratio and particle counts on small or slow devices; same idea, fewer pieces.

## Check
Run `scripts/shoot.mjs` with the default size set and look at every image. Check `scripts/check.mjs` reports zero overflow at 360 and 390.
