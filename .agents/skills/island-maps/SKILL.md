---
name: island-maps
version: 2
applies: map
proof: island-map
description: Draw routes, yards or stations on any island map. Use for the home map, journey map, Tunnel Studio, command centre and coverage maps.
---

# One island map

1. Get the lines from `islandMap()` in `public/mallon-route.js`. It holds the current plan: Mallon is **centred**. `straddieStart()` is the old V11 and is for the archive only.
2. Get Amity from `hubStudies()` in `public/amity-hubs.js`. Both 82 Claytons Road and Reserve South reach every station. Neither is the base.
3. Draw the green shore line with `drawShore` or `shoreMarkup` from `public/shore-route.js` on every map that shows Amity. It is an option beside both yards, so keep it out of their totals.
4. Where ownership matters, show the owner, the toggle and the "early guesswork" note from the same file.
5. A new build appears on every map, not just its own page.
6. Names come from the data. Never shorten or invent one on a map.

## Changes
- 2: The green shore line, the beach lost since 2022 and the row of reef show on every Amity map.
- 1: Centred Mallon everywhere. Amity shows both yards.
