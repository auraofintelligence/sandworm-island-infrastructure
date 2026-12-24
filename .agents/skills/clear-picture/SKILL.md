---
name: clear-picture
version: 1
applies: yard, station, animation, tunnel, map, coast, site, history
proof: scene-tools
description: Keep menus off the picture. Use for every map and 3D scene, above all on a phone, and whenever you add names, colours or buttons.
---

# The picture comes first

Luke, 24 December 2026: "not all menu no visible map". His mum asked what the colours meant.

1. Open it on a phone first, at 390 by 664. That is an iPhone with its own bars showing. More than half the screen must be map.
2. On a phone, only a few names, the key, the year and one reset button sit on the picture. The time line, switches and words go underneath. `sceneTools` in `public/scene-tools.js` lays this out.
3. Every map and scene has three switches: Names, Key and Full screen. They remember what the visitor chose.
4. Give the scene a `key()`. Every colour that means something gets a row, in words a stranger would use. The colours on an old map count too.
5. Full screen hides the menus. One slim bar stays, and a tap on the picture hides that as well. Escape brings everything back.
6. Show four names at most on a phone. Give the others `phone`, a list of the views that need them. Numbers people can tap always stay.
7. Lines that tangle start switched off on a phone, with a switch to bring them back.
8. On a phone a window scrolls as one page. The picture fills the first screen and the words peek in below it.
9. A button in the words scrolls back up to the picture it changes.
10. Then check a phone on its side, a tablet and a tall monitor.

**Copy from:** `public/history-view.js` and `public/scene-player.js`. **Checks:** `tests/scene-tools.test.cjs` opens a real browser at phone size.

## Changes
- 1: Menus under the picture on phones, with switches for names, key and full screen.
