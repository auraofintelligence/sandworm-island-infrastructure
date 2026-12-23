---
name: coast-works
version: 1
applies: coast
proof: coast-ground, shaft-kit, scene-player
description: Build a small station on the shore. Use for a reef terminal, sand pump, ferry lift, outlet or any other work beside a beach or boat ramp.
---

# Small on top, busy underneath

The beach and the ramp belong to everyone. Almost everything happens below them.

1. Luke's pin is the middle of the scene. Measure everything from it in metres. Never move it or rename the station.
2. Lay the real photo on the real heights with `coastGround`. If the heights are a guess, say so on the page.
3. The tunnel stays underground. Bring loads up a 5 m lift from `shaft-kit.js`. When nobody is working, the lid is shut and the rest folds away.
4. Check that every load fits. Its corners stay inside the tunnel's clear circle, through every turn.
5. Share the ramp. Keep the boat, crane and fence clear of it, or say plainly that boats wait. A load never passes over ground people can reach, so close it off with a barrier that meets the water.
6. Cut the ground open, so people can see the lift, the tunnel and the load. Give `openCut` the wall sizes, so the concrete shows as solid.
7. Draw high and low tide. An outlet sits above the highest tide. A pump runs on the incoming tide.
8. Say how far the lid is from the tree line, and how many years that lasts at the current loss.
9. Say what could stop it, in plain words, beside the good news.
10. Design for what works first. Then list the rules that would need a yes or a change, who decides, and when people can comment.
11. Show the photo credit. Queensland's yearly aerial photos are for non-commercial use, so ask first before they go in anything sold.

**Copy from:** `public/reef-terminal-3d.js` (loads) and `public/sand-pump-3d.js` (sand). Keep sums in their own file, with no 3D in it, so tests and words share them. **Checks:** `tests/coast-works.test.cjs`.

## Changes
- 1: Pin first, photo on real heights, hidden lift, shared ramp, loads behind a barrier, tides, tree line, risks and rules.
