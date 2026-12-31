---
name: assets-plan
description: Required assets, preferred specs, sourcing policy and current missing-asset status
metadata:
  type: project
---

# Asset manifest plan (KTM Bikeville)

Policy: real, licensed KTM media preferred; screenshots of reference (screenshots/*.png) are visual specs only, not production assets; missing assets are reported in ASSETS.md in-repo, never silently substituted with blurry stand-ins. Placeholders are labelled "TEMP".

| Asset | Section | Preferred spec | Source | Status |
|---|---|---|---|---|
| KTM Bikeville logo (orange block KTM + BIKEVILLE) | Preloader, header | SVG, transparent | KTM brand assets / license needed | MISSING (TEMP text logo) |
| Hero film frames | Hero | ~300 frames, 1920x1080 webp; phones 150 smaller frames; upright tall crop | create or license cinematic sequence | MISSING (TEMP canvas gradient frames) |
| Bike cut-outs ×5 (1290 S Adventure S, 1390 Super Duke R, 350 EXC-F, 390 Enduro R, RC 390) | Showroom/configurator/types/footer | transparent WebP/PNG, ≥2000px longest side, three-quarter facing right, background removed | official KTM media | MISSING (TEMP silhouette cards) |
| Depth + normal maps ×5 | Showroom | same size as cut-outs; normal in R/G, depth in B | generate from cut-outs | MISSING |
| Paint masks ×4 (non-orange bikes) | Configurator repaint | body panels red, shading green, trim blue | generate | MISSING |
| Rider action photos ×6 | Riders gallery | high-res framed photography | license | MISSING |
| Room murals ×4 (Dirt/Track/Street/Trust) | Riders gallery | wall-scale artwork | create/license | MISSING |
| Rider reels ×4 | Blogs/reels | vertical video, small silent loop + full sound film | license | MISSING (TEMP colour bars) |
| Trade photos ×2 (buy/sell) | Trade | wide photos | license | MISSING |
| RC 390 photo + road plate | Footer | three-quarter photo, painted road | license/create | MISSING |

Implementation note: all scene code accepts `src` props so dropping real assets in later requires no code changes.
