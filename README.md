# Exchange 404 — The Unclaimed Trunk Switchboard

A haunted 404 error page for the **hax.baby 404 Hackathon** ("The missing page files"), built in the 24-hour sprint of 29–30 November 2026.

**One-line pitch:** a missing URL is a misrouted long-distance call landing on an abandoned 1970s manual switchboard. Patch the cord into Jack 404 and the exchange prints you a trunk slip for the call that never existed — the slip carries you home.

## The world

**Haunted** — "The Last Transmission". Palette verbatim from the brief: `#12090c` Blackout cabinet / `#f1e6d6` Station lettering / `#ff5c61` Recording ink / `#9dff7a` Tuning phosphor.

## What it does

- **True HTTP 404, in place.** Every unmatched route — shallow (`/ghost`) and nested (`/deep/lost/page`) — serves the switchboard with document status 404. Never a 200, never a redirect.
- **One interaction:** patch the braided cord into **Jack 404 (The Dead Line)**. Three coordinated beats: a URL-seeded phosphor oscilloscope wakes, a relay clicks (only if you flip the AUDIO toggle — default OFF, silent on load), and an **Intercepted Trunk Slip** slides out — the exact broken URL as plain text, a deterministic procedural-SVG waveform fingerprint, the exchange time, and a 2-line overheard fragment chosen deterministically from a handcrafted pool of 32 (same URL → same fragment, same wave).
- **Helpful while lost:** plain-language error above the fold, a permanently visible **Connect to Home** link (a real link, works in a fresh tab with zero history), and a fuzzy route matcher (Levenshtein + token match) that suggests the nearest real route in glowing green.
- **A secret:** patch Jack 404 three times, or type `404`, to unlock the **Night Operator's Log**.
- **Accessible:** keyboard-first (every jack is a native `<button>`, 48px targets), `aria-live` announcements, `prefers-reduced-motion` path (static waveform, no animation), lettering-on-cabinet contrast 15.9:1 (verified, not claimed), 360px mobile layout, no audio on load, no jumpscares.
- **Zero external requests.** All artwork is procedural SVG + CSS. No third-party images, fonts, audio, trackers, or analytics.

## Stack & 404 routing

- **Astro 7 (static output) + vanilla TypeScript/CSS**, deployed on **GitHub Pages**.
- `src/pages/404.astro` compiles to `dist/404.html`. With no rewrites, no SPA routing, and no catch-all configured, GitHub Pages serves `dist/404.html` in place with HTTP 404 for every unmatched route. All asset paths carry the `/exchange-404` base (`/exchange-404/assets/...`), so nested missing URLs never break CSS/JS. The `gh-pages` branch carries an empty `.nojekyll` so Pages serves the `_astro/` bundle.
- Real 200 pages: `/`, `/about`, `/directory`, `/archive`.
- Explicitly avoided: React, Next.js, SPA routing, wildcard catch-alls, Service Workers, any backend/database/runtime AI API.

## Run it locally

```sh
npm install
npm run dev      # local dev server at localhost:4321 (dev serves at root; base '/exchange-404' applies to the production build)
npm run build    # production build to ./dist/
npm run preview  # preview the production build
```

## Verify the 404 (do this before submitting)

```sh
curl -I https://<your-site>/ghost           # expect: HTTP/2 404, no location: header
curl -I https://<your-site>/deep/lost/page  # expect: HTTP/2 404 in place
curl -I https://<your-site>/                 # expect: HTTP/2 200
curl -I https://<your-site>/assets/global.css # expect: HTTP/2 200
```

Also check in a fresh private/incognito tab: hard-reload two invented URLs (one shallow, one nested) — document status 404 in DevTools Network (Doc filter), zero console errors, and the Home escape link opens a real 200 page in a fresh tab.

## Project story

The brief said: turn the web's most disappointing dead end into its strangest, kindest, most unforgettable detour. We picked Haunted and invented one place inside it — an abandoned manual telephone exchange, Exchange 404, where a missing URL is a misrouted call. Three brainstorm legs (Notion AI, Gemini, ChatGPT) independently converged on Haunted; the merged winner takes Gemini's switchboard as its backbone, the slip-as-accessioned-artifact treatment from GPT's NEVERWHERE ("EXHIBIT NO. 404", "We kept its absence."), and Notion's restraint discipline (one interaction, nothing gating navigation). The whole thing was built during the sprint: Astro static site, vanilla TypeScript interaction, procedural SVG artwork, 32 original overheard fragments, and a fuzzy matcher so the page guesses where you meant to go.

## AI tools & asset disclosure

- **AI tools used:** Brainstorm legs — Notion AI, Gemini, and ChatGPT each contributed one concept during the brainstorm; the merged concept was assembled by hand from those three files. Code and copy — written by Muse (Meta's AI coding agent) from the merged build spec, with the human builder directing the work. No AI tool generated images, audio, or video for this site.
- **Assets:** All artwork is procedural SVG and CSS created during the sprint; no third-party images, fonts, or audio. The only open-source dependency is the Astro static-site framework (MIT licence). No trackers, no analytics, no external requests.
- **Content note:** All copy, transmissions, and overheard fragments are original writing created during the sprint.
