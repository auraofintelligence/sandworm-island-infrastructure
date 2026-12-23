---
name: yards-3d
version: 3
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
5. Draw what people already know: the real streets with their names, the site gate, and any club, field, shed or house next door. If a neighbour is half outside the block, make the block bigger. Label them first. This is how people find where they are.
6. Give it these views: whole yard, cutaway, sand out, the lift and from above. Label the parts and each station with its full name. The whole-yard view takes in the street entrance and the neighbours.
7. Each yard gets its own layout. A copied turntable or heading must fail a test.
8. More than one tunnel? Read `launch-lift` too.
9. The machine is the working one, `liveTBM`. Never shrink or simplify it for a yard. Underground, it builds real rings.
10. The yard casts its own wall segments with `castingPlant`, keeps them in stacks of three and moves them by trolley, crane and carrier. A whole ring never stands in a yard.

**Copy from:** `public/amity-yard-3d.js` (scene), `public/amity-neighbours.js` (what is next door), `public/amity-yard-view.js` (viewer), `tests/amity-yard-3d.test.cjs` (checks).

11. If a tunnel would pass under a building or a field, say so on the page.

**Look before you finish.** Take pictures of every view at phone and desktop size and look at them.

## Changes
- 3: Real streets, site gate, neighbours and a sand-out view.
- 2: Working machine, segments cast and moved on site, never whole rings.
- 1: 3D first, on surveyed ground with the aerial photo, trees, real machines and a cutaway.
