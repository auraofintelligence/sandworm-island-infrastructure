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

## Put it on a map or a scene

- The shared player and the yard viewer have it already.
- Any other canvas: give its box the class `mapBox`, link `scene-tools.css`, and call `sceneTools(box,{canvas,about,changed})`.
- Anything drawn over the canvas goes in a `.mapStage` with it. A play bar after that is a `.mapBar`. Buttons of its own go in `.mapTools`.
- Names made of page elements get the class `y3Name`. Names drawn on the canvas ask `tools.names`, and keep off the boxes in `tools.blocked()`.
- `from` lists the page's view buttons in full screen. `menus` is for a map that is the whole page.
- A flat plan that needs zoom uses `flatView` in `public/flat-view.js`.

**Copy from:** `public/history-view.js` for a player, `public/spaceport-study.js` for a small map. **Checks:** `tests/scene-tools.test.cjs` and `tests/map-tools.test.cjs` open a real browser at phone size. Add a new page to the list in the second one.

## Changes
- 1: Menus under the picture on phones, with switches for names, key and full screen.
