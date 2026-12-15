# Brand: logo files

**Status: FINAL, approved by the project sponsor on 15 December 2026.** Use these files
as they are. Changes need a new approval and an entry in `../11-decisions-and-risks.md`.

Redrawn as vector from the foundation's printed logo (December 2026 snapshot), with one
change requested by the project sponsor: "FOUNDATION" is tightened and moved slightly
left, and "TANZANIA" follows it at the same size, so the line reads
**FOUNDATION TANZANIA**. The umbrella handle runs behind the lettering down to the bottom of the "m" and its hook
curls to the right, as in
the original. The rest matches the original. The full-colour logo is the main logo; the
white logo is for dark blue backgrounds (used on the proposal cover).

| File | Use |
| --- | --- |
| `umbrella-foundation-tanzania-logo.svg` / `.png` | Main logo, full colour, on white or light backgrounds |
| `umbrella-foundation-tanzania-logo-white.svg` / `.png` | On dark or photo backgrounds |
| `umbrella-foundation-tanzania-logo-orange.svg` / `.png` | Single colour (print, stamps, embroidery) |
| `umbrella-foundation-tanzania-mark.svg` / `.png` | Umbrella only: favicon, social avatar (transparent) |
| `umbrella-foundation-tanzania-mark-app.svg` / `.png` | Umbrella on a white rounded square: app icon |

SVGs are self-contained (text converted to outlines). PNGs are 2x renders.

## Colours

| Name | Hex |
| --- | --- |
| Umbrella yellow (top / bottom) | `#FFD54A` / `#FBB321` |
| Wordmark orange gradient (top / bottom) | `#F9A11B` / `#EF5A24` |
| FOUNDATION TANZANIA | `#C9471B` |
| Umbrella shaft | `#2E2A2B` |

## Font

Wordmark set in **Quicksand** (Bold for "The Umbrella", SemiBold for the line below),
licensed under the SIL Open Font License. The original print's typeface is not
confirmed; if the foundation has the original artwork, compare and adjust.

## Regenerate

```bash
curl -sSfL -o Quicksand.ttf "https://raw.githubusercontent.com/google/fonts/main/ofl/quicksand/Quicksand%5Bwght%5D.ttf"
```

```bash
pip install fonttools && python3 docs/brand/make_logo.py Quicksand.ttf docs/brand
```

```bash
node docs/brand/render.js docs/brand
```

The render step needs Playwright with Chromium.
