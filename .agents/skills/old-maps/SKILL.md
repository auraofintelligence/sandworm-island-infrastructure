---
name: old-maps
version: 1
applies: history
proof: history-scene, scene-player
description: Line up old maps, surveys and photos of a place and show them beside a 3D version on one time slider. Use to add a year to Amity through time, or to make the same thing for another place.
---

# Real maps first, then the 3D

People should always be able to flip to the original and check the 3D against it.

1. Find the original and its licence. State archives, the state's historical maps and aerial photos, libraries and council studies are good places. Never tick terms or sign in for Luke. Ask him.
2. Line it up on things that have not moved: lot corners and street ends that are still there. Aim for two metres. Say how close you got.
3. Use the shared frame in `public/amity-history-data.js`, in metres from the shore line's origin. Then every map, photo and 3D part lands on the same spot.
4. Trace only what the map shows. If a survey covers part of the shore, set `known` in `public/amity-history.js` so the rest is marked as a guess.
5. A place nobody has pinned down says "about here". Never invent a house, a name or a date. Give each story its source.
6. Show the original whole, with its title and notes. Do not clean it up or crop out what it says.
7. Count what has gone from the outlines, not by eye. The test compares the sums with the stored counts.
8. Quandamooka history is older than any map here. Say so, and leave the telling to them.
9. Show the credit for the picture on screen, and put its full terms in `public/qsat-credits.txt`.
10. Add the year to `stops`. The slider, the notes, the chart and the table follow.

**Copy from:** `public/history-3d.js` and `public/history-view.js`. **How it was made:** `docs/amity-history.md`. **Checks:** `tests/amity-history.test.cjs`.

## Changes
- 1: Originals and 3D on one slider and one camera, measured lines apart from guesses, sources beside each story.
