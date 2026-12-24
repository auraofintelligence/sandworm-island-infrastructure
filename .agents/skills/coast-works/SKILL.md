---
name: coast-works
version: 7
applies: coast
proof: shaft-kit, scene-player
description: Build a small station on the shore. Use for a reef terminal, sand pump, ferry lift, outlet or any other work beside a beach or boat ramp.
---

# Small on top, busy underneath

The beach and the ramp belong to everyone. Almost everything happens below them.

1. Luke's pin is the middle of the scene. Measure everything from it in metres. Keep the station's name. The spot is a guess, so move it when he finds a better one, and tell him.
2. Send sand to the sheltered side, at the end the waves push it from. Ask which way before drawing a pipe. From above, show the tunnel and the pipe on the ground, so people can see where they go.
3. Check the date of the photo first. Beaches move. Measure today's shore from a free satellite pass (`docs/shore-measure.md`), draw what has gone, and say both dates on the page. Then lay the photo on the real heights with `coastGround`, or `createShore` for a long stretch. If the heights are a guess, say so on the page.
4. The tunnel stays underground, and it is the 4.5 m one. Bring loads up the lift in `shaft-kit.js`, 6.2 m inside. When nobody is working, the lid is shut and the rest folds away.
5. Send things whole. A reef block is cast in one piece and rides standing up. Its corners stay inside the tunnel's clear circle, through every turn. Test the drawn shape, not only the sum.
6. Draw the place as it stands today first, from the state's height map and a 10 cm photo, behind a **Today** button (`docs/amity-ramp.md`, `ramp-today.js`). Then use what is there. A barge that lands on the old ramp needs no crane.
7. A public ramp never closes. Loads stay inside a fence that goes away after, and never pass over people.
8. Cut the ground open, so people can see the lift, the tunnel and the load. Give `openCut` the wall sizes, so the concrete shows as solid.
9. The sea is a surface at tide level, with the photo on it. Never drape the photo over the seabed, or boats look like they fly. Put `foam` where hulls and posts meet the water, and look at it from a low angle.
10. Sand drops through the road into a funnel, and pumps wait below it: `pump-room.js`. Nothing parks in the tunnel. Size a machine from a maker's sheet, then test the sums on one that already runs (`docs/sand-pump.md`).
11. Draw high and low tide. An outlet sits above the highest tide. A pump runs on the incoming tide.
12. Say how far the lid is from the tree line, and how many years that lasts at the current loss.
13. Say what could stop it, in plain words, beside the good news.
14. Design for what works first. Then list the rules that would need a yes or a change, who decides, and when people can comment.
15. Use one name and one number for each thing on screen. On the green line every spot is "Pump" and its place from Toompany. A cap is only the lid.
16. Show the photo credit. Queensland's yearly aerial photos are for non-commercial use, so ask first before they go in anything sold.

**Copy from:** `public/reef-terminal-3d.js` (loads), `public/sand-pump-3d.js` (sand) and `public/shore-line-3d.js` (a long shore). Keep sums in their own file, with no 3D in it, so tests and words share them. **Checks:** `tests/coast-works.test.cjs`, `tests/shore-line.test.cjs`.

## Changes
- 7: The real place first, from a survey, behind a Today button. A barge that lands on what is there and loads itself.
- 6: One name and one number for each pump, and guide lines that fade out up close so the real pipe shows.
- 5: The 4.5 m tunnel, whole reef blocks, a bigger lift, and a funnel with real pumps at every spot.
- 4: Check the photo's date, measure today's shore from a satellite and show what has gone.
- 3: The pipe goes to the sheltered side, and the tunnel and pipe show from above.
- 2: The sea lies at tide level, with foam at every hull and post.
- 1: Pin first, photo on real heights, hidden lift, shared ramp, loads behind a barrier, tides, tree line, risks and rules.
