# Rima's Odissi Rangapravesh — Interactive Ebook Brochure

Standalone ebook-style digital brochure for **`brochure.aarbees.org`**, sourced from Canva (`https://canva.link/icyrh8xq5jq5xv4` / design `DAHeTFog6dY`).

## Features

- **Book Spread & Single-Page Modes**: Two-page open book spread on desktop (with spine shadow and page-turn animation) and automatic single-page mode on mobile/tablet.
- **Table of Contents Drawer**: Thumbnail index of all 8 booklet pages for instant navigation.
- **Reflowable Text Reader**: Accessible text edition of every section (Odissi art form, Guru Smt. Supradipta Datta, Disciple Rima Bhattacharjee, Repertoire Parts I & II, Gratitude).
- **Zoom, Keyboard & Touch Support**: Zoom (`100%` / `125%` / `150%`), `←`/`→` keyboard navigation, touch swipe, URL hash deep-linking (`#page=3`), and print PDF download.

## Local Development & Verification

```bash
npm test
npm run dev
# Open http://localhost:4322
```

## Hosting on `brochure.aarbees.org`

### Option A: Docker / Dell Wyse (`wyse-docker`) + Cloudflare Tunnel

1. Copy/clone this repo to `/opt/stacks/rb-aarbees-brochure` on `wyse-docker` (ensure `wyse_net` exists).
2. Run:
   ```bash
   docker compose up -d --build
   ```
3. In Cloudflare Zero Trust → Tunnels → Public Hostname, add:
   - **Hostname**: `brochure.aarbees.org`
   - **Service**: `http://rb-aarbees-brochure:8082`

### Option B: Cloudflare Pages (Direct Static Hosting)

1. Run:
   ```bash
   npx wrangler pages project create rb-aarbees-brochure --production-branch=main
   npm run deploy:cf
   ```
2. In Cloudflare Dashboard → Pages → `rb-aarbees-brochure` → Custom domains, add `brochure.aarbees.org`.
