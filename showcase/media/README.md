# Morrow publication assets

Open `showcase/media/` through the showcase server. Select a format and language to preview or download the exported PNG. The README covers use Russian copy for the project's public README. The gallery theme also switches its controls and navigation while each publication retains its art direction.

| Asset | Pixels | Composition |
|---|---|---|
| Link preview | 1200 × 630 | Buyer question beside two licence tickets |
| Square | 1080 × 1080 | New purchase and renewal codes on the same order sheet |
| Portrait | 1080 × 1350 | Two licence tickets and their common conditions |
| Story | 1080 × 1920 | Buyer question, clarification and selected order code |
| README cover | 1600 × 480 | Approved wordmark and chat avatar in light and dark |

The order example is for 20 commercial nodes and one year. In the 20–24-node band, the new purchase uses KL4869RANFS and renewal uses KL4869RANFR. [Softline Store product page](https://store.softline.ru/kaspersky/kaspersky-total-security-dlya-biznesa/)

## Regenerate

Run `node showcase/media/render.cjs` from the repository root after installing the frontend's Playwright dependency and its Chromium browser. The generator reads the shared SVG masters and the repository's local Inter and JetBrains Mono font files. No network access or account is required during generation.

The generator writes social images and a [machine-readable manifest](../../docs/social/manifest.json) under `docs/social/`. It also writes `docs/readme/banner.light.png` and `docs/readme/banner.dark.png`. Edit copy in `src/campaign.cjs` and composition in `src/artwork.css`.
