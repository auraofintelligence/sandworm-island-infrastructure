---
name: tours-and-simulations
version: 2
applies: animation
description: Make or change a guided tour, animation or simulation. Use for anything that plays, scrubs or moves.
---

# Things that move

1. One clock drives everything. Setting the same time twice gives the same picture.
2. Use `scenePlayer` in `public/scene-player.js` for play, pause, slider, named steps, view buttons and labels. Never write another player.
3. Nothing moves by itself for people who ask for reduced motion. Draw only when something changes.
4. Show what is happening inside. If it is underground, cut it open.
5. Reuse the parts from the 3D models. Never redraw a machine for a tour.
6. Slow down for the first of anything, then speed up. People need to see one piece move before twelve.
7. At most three views per journey stop. Add the scene to `public/journey-catalogue.js` and to `system/places.json`.
8. For the featured build, edit `public/new-build.js`, then run `node scripts/reading-map.mjs`. That one record moves home, menu, site map and journey.

**Copy from:** `public/coast-view.js`. **Checks:** `tests/coast-works.test.cjs`, `tests/island-tour.test.cjs`.

## Changes
- 2: One shared player for every scene with a story, and slow first moves.
- 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.
