# Sandworm Subterranean Systems | Island infrastructure edition

New independent site prepared for Cloudflare, preserving the original GitHub Pages edition on main. Island infrastructure revision 13 December 2026.

17 chapters including the six-page Gumpi case, licence, cost and material scenario calculators, robotic aquaculture and off-world construction analogue research, selected existing raster concept artwork and a PNG favicon, responsive navigation, footer chapter links, previous/next and return to top. No accounts, backend, telemetry or dependencies. This is not an approved engineering design.

## Gumpi ferry terminal business case

Start at public/gumpi.html. Six linked pages cover the offer, design, access, local production, costing and schedule of evidence checks. The ferry case uses site photographs. The homepage sprite sheet is navigation artwork.

The four field photographs are from the Gumpi Open Data Lab, captures 1, 13, 15 and 33 on 7 June 2026. Use full 2:1 originals only inside the 360° viewer in public/gumpi-360.js. Its opening angles and horizon settings are for viewing. Use the ordinary consultation board photograph for social previews. Do not use panorama crops, flat thumbnails, image links or CSS backgrounds. Test drag, pinch, zoom, reset, expanded mode and the software renderer after changing the viewer.

The $41 million figure is the published City Deal commitment. This project makes no fixed-price offer. Package inputs are deliberately blank until measured or assigned an explicit working basis. Saved JSON stays with the user. Keep personal or commercially restricted details out of public submissions.

Run `node --test tests/*.cjs` to check the panorama rules, costing and staffing. When editing the register, update gumpi-evidence.html and gumpi-register.csv together. Check the Cloudflare production branch before changing deployment configuration.

## Deploy

Cloudflare Workers static assets: connect this repository and select branch `cloudflare-first-principles`, use the included wrangler.jsonc, no build step, deploy command `npx wrangler deploy`. Alternatively Cloudflare Pages: select this branch, no framework or build command, output directory `public`. Do not change the original GitHub Pages source branch.

## Sources

See public/sources.html. Public primary and independent estimates are distinguished. All alternative costs are illustrative until validated.

## Licence

Strange But True Public Source Licence, see LICENCE.md. Original work copyright 2026 Luke Nathan Hayes / Strange But True / Aura of Intelligence. Third-party references retain their rights.

Engineering specifications have not yet been developed. Do not add schematic drawings or SVG assets to this edition.
