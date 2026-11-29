// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
// Static output: every page prerenders to HTML. src/pages/404.astro
// becomes dist/404.html, which GitHub Pages serves in place with HTTP 404
// for any unmatched route (shallow or nested) — no rewrites, no
// catch-all, no server code that could mask a missing route as 200.
export default defineConfig({
  output: 'static',
  // GitHub Pages project site serves under /exchange-404/ — every
  // root-relative URL must carry the base or it 404s on the live host.
  base: '/exchange-404',
});
