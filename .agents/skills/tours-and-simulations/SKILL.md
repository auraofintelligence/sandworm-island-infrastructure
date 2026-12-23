---
name: tours-and-simulations
version: 1
applies: animation
description: Make or change a guided tour, animation or simulation. Use for anything that plays, scrubs or moves.
---

# Things that move

1. One clock drives everything. Setting the same time twice gives the same picture.
2. Give people play, pause and a slider. Name each step in a few words.
3. Nothing moves by itself for people who ask for reduced motion. Draw only when something changes.
4. Show what is happening inside. If it is underground, cut it open.
5. Reuse the parts from the 3D models. Never redraw a machine for a tour.
6. At most three views per journey stop. Add the scene to `public/journey-catalogue.js` and to `system/places.json`.
7. For the featured build, edit `public/new-build.js`, then run `node scripts/reading-map.mjs`. That one record moves home, menu, site map and journey.

## Changes
- 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.
