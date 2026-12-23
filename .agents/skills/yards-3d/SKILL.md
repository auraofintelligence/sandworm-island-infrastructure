---
name: yards-3d
version: 2
applies: yard
proof: tunnel-machine, segment-plant, wall-stacks
description: Build or change a construction yard. Use for any yard, plant layout or yard animation. Every yard is a real 3D scene, never only a drawing.
---

# Yards are 3D

A flat plan is a reference. The yard itself is a 3D scene a visitor can turn, cut open and play.

1. Start from the site: lot outline, road, creek, neighbours and ground heights. See `sites-and-coast`.
2. Lay it out in a plan module that can be tested, such as `public/amity-yard.js`. The 3D scene reads that plan. Never type positions twice.
3. Use the parts in `system/parts.json`. Never draw a stand-in for a machine that already exists.
4. Drape the aerial photo over the surveyed ground. Clear the works. Keep trees where the photo shows them.
5. Give it four views: whole yard, cutaway, the lift and from above. Label the parts and each station with its full name.
6. Each yard gets its own layout. A copied turntable or heading must fail a test.
7. More than one tunnel? Read `launch-lift` too.
8. The machine is the working one, `liveTBM`. Never shrink or simplify it for a yard. Underground, it builds real rings.
9. The yard casts its own wall segments with `castingPlant`, keeps them in stacks of three and moves them by trolley, crane and carrier. A whole ring never stands in a yard.

**Copy from:** `public/amity-yard-3d.js` (scene), `public/amity-yard-view.js` (viewer), `tests/amity-yard-3d.test.cjs` (checks).

**Look before you finish.** Take pictures of every view at phone and desktop size and look at them.

## Changes
- 2: Working machine, segments cast and moved on site, never whole rings.
- 1: 3D first, on surveyed ground with the aerial photo, trees, real machines and a cutaway.
