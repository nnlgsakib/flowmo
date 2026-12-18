# Stacks

flowmo is stack-neutral. Detect what exists, follow that framework's current conventions, and keep the same architecture in every stack:

1. **Content** in one module, rendered as HTML on the server or at build time.
2. **Islands** for interaction: small client components that hydrate only what needs JavaScript.
3. **One stage**: a single fixed canvas behind the page for any WebGL, loaded after first paint with a dynamic import, never blocking content.
4. **One motion runtime**: CSS first; one JS library only when CSS cannot do it.

## Detect
Check `package.json` dependencies and config files:

| Signal | Stack |
|---|---|
| `next`, `next.config.*`, `app/` or `pages/` | Next.js |
| `vite` + `react` | React on Vite |
| `nuxt`, `nuxt.config.*` | Nuxt |
| `vue` + `vite` | Vue on Vite |
| `@sveltejs/kit`, `svelte.config.*` | SvelteKit |
| `astro`, `astro.config.*` | Astro |
| `@remix-run/*`, `react-router` v7 framework mode | React Router / Remix |
| `index.html` with no framework | Plain HTML, CSS, JS modules |

Frameworks change quickly. Before writing framework code, read the docs shipped in `node_modules` for the installed version (for example `node_modules/next/dist/docs/`, package READMEs, changelogs) and heed deprecation warnings from the dev server and build. Do not rely on memory for APIs.

No project yet? Ask which stack the user wants. If they have no preference: Astro for mostly-static marketing sites, Next.js when the site will grow into an app or needs React, plain HTML for a single page with no build step wanted.

## Per stack

### Next.js (App Router)
- Pages and sections are server components. Only interactive parts get `"use client"`.
- WebGL stage: a client component that `import()`s the stage module inside `useEffect`, so three.js never enters the server bundle or the first-load JS.
- Fonts: `next/font` (self-hosted, `size-adjust` fallback, no layout shift). Images: `next/image` with explicit sizes.
- Metadata API for titles, Open Graph, icons; `opengraph-image.tsx` to generate the social image.
- Prefer static rendering for marketing pages; confirm in the build output that routes are static.

### React on Vite / React Router
- Same island idea: lazy-load the stage with `React.lazy` or a dynamic `import()` in an effect.
- Pre-render marketing routes (framework mode, or a prerender plugin) so content is HTML, not an empty root.
- React Three Fiber suits teams that want scene graphs as components; plain three.js is lighter and easier to control for one custom scene.

### Vue / Nuxt
- Nuxt: `<ClientOnly>` or a `.client.vue` component for the stage; `nuxt generate` or hybrid rendering for static pages; `@nuxt/fonts` or self-hosted fonts.
- Vue on Vite: mount the stage in `onMounted`, dispose in `onBeforeUnmount`.

### SvelteKit
- Stage in `onMount` with dynamic import; `export const prerender = true` for marketing routes.
- Svelte transitions and `animate:` cover many UI motions without a library.

### Astro
- Content in `.astro` (zero JS by default). Islands with `client:visible` or `client:idle`. The stage as one island with `client:only` set to the UI framework or a plain `<script>`.
- View transitions are built in for multi-page sites.

### Plain HTML
- Semantic HTML file, one CSS file, `<script type="module">` that dynamically imports the stage after `DOMContentLoaded`.
- Import maps or a tiny bundler (Vite) when using npm packages such as three.

## Shared wiring
- **Smooth scroll** (optional): Lenis, only when it improves feel, never with reduced motion. If GSAP ScrollTrigger is also used, drive both from one loop (see `motion.md`).
- **State between DOM and canvas**: a tiny shared module (plain object or event target) rather than a state library.
- **Cleanup**: every effect that adds listeners, observers, rAF loops or GPU resources removes them on unmount. Hot reload will otherwise stack loops.
- **Styling**: use what the project uses (CSS, CSS Modules, Tailwind, vanilla-extract). In a new project plain CSS with custom properties is enough for most marketing sites.
