---
name: scene-controls
version: 2
applies: yard, station, animation, tunnel
proof: scene-controls, scene-labels
description: Let people move around a 3D scene. Use for any canvas a visitor can turn, zoom or slide, and for any new viewer.
---

# One way to move around

People judge a model by whether they can get close to the part they care about.

1. Use `sceneControls` in `public/scene-controls.js`. Never write new orbit, wheel or pinch code.
2. Zoom goes to the spot under the pointer or between the fingers. A zoom that only aims at the middle fails.
3. Double-click or double-tap flies there. Labels in a scene are buttons that fly to their part.
4. Two fingers, right-drag and shift-drag slide the view. Home and the reset button undo everything.
5. Let people get close: about a metre for a yard, closer for a machine.
6. When something moves, carry the view along with it by the distance it moved. Never snap back to a preset.
7. Call `seatZoom` when a play bar or menu covers part of the picture, so the buttons stay clear of it.
8. Labels never cover the thing they name, or a machine, a button or each other. Use `sceneLabels` in `public/scene-labels.js`, which sits each one beside its part with a thin line. Give a pin `look` for the exact part, `size` for the metres to leave clear and `from: 'side'` for tall things. List machines with no label under `avoid`.
9. A small model in a long page takes `page: true`, so the page still scrolls until it is clicked.

A scene that works out its own middle passes that as `base` and adds `controls.offset`. Otherwise pass its `centre`.

**Copy from:** `public/amity-yard-view.js`. **Checks:** `tests/scene-controls.test.cjs`, `tests/scene-labels.test.cjs`.

## Changes
- 2: Labels sit beside their part with a thin line, and never cover a machine.
- 1: Zoom to the pointer, fly to a spot, slide, reset and keyboard, shared by every scene.
