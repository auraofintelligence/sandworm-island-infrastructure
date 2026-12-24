---
name: site-today
version: 1
applies: site
proof: site-scene, site-plan
description: Model a real place as it stands today, in 3D, before designing anything on it. Use for the concrete plant, the bus depot, Flinders HQ and any site with buildings on it already.
---

# What is there now comes first

Luke wants to see the real place before anyone adds to it. It shows what has to move and who has to agree.

1. Get three things for the block: the state's aerial photo at 10 cm a pixel, bare ground heights and the lot lines. `docs/dunwich-yards.md` has the links and the steps.
2. Trace roofs, walls, heaps, fences and vehicles in metres, straight off the photo with a 10 m grid over it. Put them in a plan file like `public/town-sites.js`. The 3D reads that file.
3. Roofs and heaps wear the photo, so rust, skylights and sand keep their real colours.
4. Get heights from shadows. Find something of known height in the same photo first. A bus is about 3.1 m and a concrete truck about 3.8 m.
5. Put the sun where it stood in the photo, with `sun.from`. Then drawn shadows fall on the real ones.
6. Paint out anything that moves in the story, with its shadow. Otherwise a ghost stays behind.
7. Leave out people's homes and camps. Cover them with bush in the photo and never label them.
8. Vehicles come from `public/vehicles.js`. They drive on the left and use the real gate.
9. Count the open ground with `openGround()`. It leaves out roofs, heaps and trees, and finds the widest clear circle. Compare that with the size of the launch lift.
10. Say what is measured, what is traced and what is a guess. The working day is always a guess.
11. It is someone's workplace. Say who would have to agree to any change.

**Copy from:** `public/town-3d.js`, `public/town-view.js`. **Checks:** `tests/dunwich-yards.test.cjs`.

## Changes
- 1: The concrete plant and the bus depot as they are today, from the 2022 photo.
