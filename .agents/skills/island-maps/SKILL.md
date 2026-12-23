---
name: island-maps
version: 1
applies: map
proof: island-map
description: Draw routes, yards or stations on any island map. Use for the home map, journey map, Tunnel Studio, command centre and coverage maps.
---

# One island map

1. Get the lines from `islandMap()` in `public/mallon-route.js`. It holds the current plan: Mallon is **centred**. `straddieStart()` is the old V11 and is for the archive only.
2. Get Amity from `hubStudies()` in `public/amity-hubs.js`. Both 82 Claytons Road and Reserve South reach every station. Neither is the base.
3. Where ownership matters, show the owner, the toggle and the "early guesswork" note from the same file.
4. A new build appears on every map, not just its own page.
5. Names come from the data. Never shorten or invent one on a map.

## Changes
- 1: Centred Mallon everywhere. Amity shows both yards.
