# Rima’s Odissi Rangapravesh — Digital Ebook Brochure (`brochure.aarbees.org`)

Standalone, borderless ebook-style recital brochure for **`brochure.aarbees.org`**, sourced from Canva (`DAHeTFog6dY`).

## Domain & Repository Map

| Subdomain | Purpose | Local Folder | GitHub Repo | Cloudflare Pages Project |
|---|---|---|---|---|
| **`aarbees.org`** | Main Portfolio, Repertoire, Gallery & Artist Studio | `/Users/td/Projects/RB-aarbees-org` | `dtatha/RB_aarbees_org` | `rb-aarbees` |
| **`brochure.aarbees.org`** | Interactive Rangapravesh Ebook Brochure (`EN` / `বাংলা` / `हिन्दी`) | `/Users/td/Projects/RB-aarbees-brochure` | `dtatha/RB_aarbees_brochure` | `rb-aarbees-brochure` |

## Language Editions

- **English**: [https://brochure.aarbees.org/](https://brochure.aarbees.org/) (`public/index.html`, `public/data/brochure.json`)
- **Bengali (বাংলা)**: [https://brochure.aarbees.org/bn/](https://brochure.aarbees.org/bn/) (`public/bn/index.html`, `public/bn/data/brochure.json`)
- **Hindi (हिन्दी)**: [https://brochure.aarbees.org/hn/](https://brochure.aarbees.org/hn/) (`public/hn/index.html`, `public/hn/data/brochure.json`)

## Features

- **Immersive Full-Screen Book Reader**: Opens edge-to-edge (`is-immersive`); double-tap anywhere to show/hide controls.
- **Reflowable NYTimes-Style Typography**: `Aa` text-size scaling (`100%`–`150%`) dynamically re-paginates text across pages without horizontal scrolling or clipping.
- **Desktop Spread & Mobile Single-Page**: Two-page open-book spread on desktop (`>= 960px`) and full-bleed single-page swipe/tap-edge navigation on mobile.
- **Table of Contents & PDF**: Section thumbnails drawer (`☰`), PDF download (`public/downloads/`), and `#page=N` deep-linking.

## Local Development & Verification

```bash
npm test
npm run dev
# English: http://localhost:4322/
# Bengali: http://localhost:4322/bn/
# Hindi:   http://localhost:4322/hn/
```

## Deployment (Cloudflare Pages)

```bash
npm run deploy:cf
```
