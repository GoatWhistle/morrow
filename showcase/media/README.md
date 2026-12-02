# Morrow publication assets

From the repository root run `python -m http.server 4187 --bind 127.0.0.1` and open the [publication gallery](http://127.0.0.1:4187/showcase/media/). Select a format and language to preview or download the exported PNG. The README previews show the transparent Morrow logo on light and dark page colours.

| Asset | Pixels | Composition |
|---|---|---|
| Link preview | 1200 × 630 | Buyer question beside two licence tickets |
| Square | 1080 × 1080 | New purchase and renewal codes on the same order sheet |
| Portrait | 1080 × 1350 | Two licence tickets and their common conditions |
| Story | 1080 × 1920 | Buyer question, clarification and selected order code |
| README cover | 1760 × 400 | Centred Morrow symbol and wordmark on a transparent canvas |

The order example is for 20 commercial nodes and one year. In the 20–24-node band, the new purchase uses KL4869RANFS and renewal uses KL4869RANFR. [Softline Store product page](https://store.softline.ru/kaspersky/kaspersky-total-security-dlya-biznesa/)

## Regenerate

Run `node showcase/media/render.cjs` from the repository root after installing the frontend's Playwright dependency and its Chromium browser. The generator reads the shared SVG masters and the repository's local Inter and JetBrains Mono font files. No network access or account is required during generation.

The generator writes the PNGs and a [manifest](../../docs/social/manifest.json). The social copy lives in `src/campaign.cjs` and the layout in `src/artwork.css`. The two transparent README banners use the [Morrow wordmark and symbol](../shared/brand/) and are exported to `docs/readme/`.
