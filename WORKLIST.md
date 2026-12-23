# Worklist

Made by `node scripts/worklist.mjs`. Do not edit by hand.
Pick one line, do one place, then follow [add-or-change-a-part](.agents/skills/add-or-change-a-part/SKILL.md).

## Yards

- [ ] **Mallon North yard**
  - Put the launch deck on a lift. Three lines meet here.
  - launch-lift 0 → 2: Ring building as the last step, elevator clear of every tunnel, rails laid behind the shield.
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.
  - yards-3d 0 → 2: Working machine, segments cast and moved on site, never whole rings.
- [ ] **Mallon South yard**
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.
  - yards-3d 0 → 2: Working machine, segments cast and moved on site, never whole rings.
- [ ] **Flinders HQ yard**
  - Flat plan only. Build it with the 3D yard scene.
  - launch-lift 0 → 2: Ring building as the last step, elevator clear of every tunnel, rails laid behind the shield.
  - scene-controls 0 → 1: Zoom to the pointer, fly to a spot, slide, reset and keyboard, shared by every scene.
  - sites-and-coast 0 → 1: Site and coast evidence, split from the old single skill.
  - yards-3d 0 → 2: Working machine, segments cast and moved on site, never whole rings.
- [ ] **Industry Court yard**
  - Flat plan only. Build it with the 3D yard scene.
  - scene-controls 0 → 1: Zoom to the pointer, fly to a spot, slide, reset and keyboard, shared by every scene.
  - sites-and-coast 0 → 1: Site and coast evidence, split from the old single skill.
  - yards-3d 0 → 2: Working machine, segments cast and moved on site, never whole rings.
- [ ] **Bus depot yard**
  - Flat plan only. Build it with the 3D yard scene.
  - scene-controls 0 → 1: Zoom to the pointer, fly to a spot, slide, reset and keyboard, shared by every scene.
  - sites-and-coast 0 → 1: Site and coast evidence, split from the old single skill.
  - yards-3d 0 → 2: Working machine, segments cast and moved on site, never whole rings.

## Stations

- [ ] **One Mile, Junner and Mallon stations**
  - Station pods and tunnel wall pods are two different designs. Choose one for small bores.
  - stations-3d 0 → 1: Shared rail and platform parts, doors that line up, full names, boarding people can play.
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.
  - tunnels-and-pods 0 → 2: 1.5 m rings of six segments, a cutter wider than the wall, and a tail skin.
- [ ] **Any Straddie or Bay Islands station**
  - stations-3d 0 → 1: Shared rail and platform parts, doors that line up, full names, boarding people can play.
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.

## Maps

- [ ] **Tunnel Studio**
  - scene-controls 0 → 1: Zoom to the pointer, fly to a spot, slide, reset and keyboard, shared by every scene.
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.

## Animations and 3D scenes

- [ ] **Tunnel lining factory**
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.
- [ ] **Flinders wash plant**
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.
- [ ] **Bay Islands service tunnel**
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.
  - tunnels-and-pods 0 → 2: 1.5 m rings of six segments, a cutter wider than the wall, and a tail skin.
- [ ] **Bay Islands subway map**
  - scene-controls 0 → 1: Zoom to the pointer, fly to a spot, slide, reset and keyboard, shared by every scene.
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.
- [ ] **Tunnel machine cutaway**
  - The cutter is drawn the same size as the wall and there is no tail skin. Its dive is too tight for one. Redraw the dive, then use the working machine from the Amity yards.
  - It has its own orbit code. It already zooms to the pointer, but share the common one.
  - scene-controls 0 → 1: Zoom to the pointer, fly to a spot, slide, reset and keyboard, shared by every scene.
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.
  - tunnels-and-pods 0 → 2: 1.5 m rings of six segments, a cutter wider than the wall, and a tail skin.
- [ ] **Tunnel machine cameras**
  - scene-controls 0 → 1: Zoom to the pointer, fly to a spot, slide, reset and keyboard, shared by every scene.
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.
- [ ] **Cutterhead gallery**
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.
- [ ] **Gravity batteries**
  - The tower in the journey still turns one way only. Move public/tour-machine.js to the shared controls.
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.
- [ ] **Brisbane branches and fleet**
  - Main lines are 4.5 m but use wall pods. Build the large container and passenger pods.
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.
  - tunnels-and-pods 0 → 2: 1.5 m rings of six segments, a cutter wider than the wall, and a tail skin.

## Old parts still in use

- [ ] `public/station-storage.js` uses `straddieStart`. Use `islandMap`. Old V11 map, before Mallon was centred.

## Up to date

- Amity · 82 Claytons Road
- Amity · Reserve South
- Journey map
- Command centre map
- Travel times and business routes

## Skills

| Skill | Version | Use it when |
| --- | --- | --- |
| [add-or-change-a-part](.agents/skills/add-or-change-a-part/SKILL.md) | 1 | What to do when you make a better part, design or process. Use when adding a machine, replacing an older version, or learning something the next yard, station or animation should have. |
| [island-maps](.agents/skills/island-maps/SKILL.md) | 1 | Draw routes, yards or stations on any island map. Use for the home map, journey map, Tunnel Studio, command centre and coverage maps. |
| [launch-lift](.agents/skills/launch-lift/SKILL.md) | 2 | Launch several tunnels from one yard. Use for any yard with two or more tunnels, turntables, launch shafts or the future self-sinking deck. |
| [scene-controls](.agents/skills/scene-controls/SKILL.md) | 1 | Let people move around a 3D scene. Use for any canvas a visitor can turn, zoom or slide, and for any new viewer. |
| [sites-and-coast](.agents/skills/sites-and-coast/SKILL.md) | 1 | Check the land and the coast before designing on them. Use for lots, access, ground heights, waterways, neighbours, pump sites, sand movement and evidence. |
| [stations-3d](.agents/skills/stations-3d/SKILL.md) | 1 | Build or change a station. Use for platforms, boarding, pods at a platform, station roofs and station names. |
| [tours-and-simulations](.agents/skills/tours-and-simulations/SKILL.md) | 1 | Make or change a guided tour, animation or simulation. Use for anything that plays, scrubs or moves. |
| [tunnels-and-pods](.agents/skills/tunnels-and-pods/SKILL.md) | 2 | Choose a tunnel size, track or pod. Use for bores, wall pods, large pods, freight, containers and passenger vehicles. |
| [yards-3d](.agents/skills/yards-3d/SKILL.md) | 2 | Build or change a construction yard. Use for any yard, plant layout or yard animation. Every yard is a real 3D scene, never only a drawing. |

## Parts

| Part | File | Make it with |
| --- | --- | --- |
| Turning launch lift | `public/launch-lift.js` | `createLift` |
| Working tunnel machine, rails and carrier slab | `public/live-tbm.js` | `liveTBM, trackWay` |
| Parked tunnel machine, for exhibits only | `public/garden-machine.js` | `parkedTBM` |
| Wall segments: racks, carrier and built rings | `public/lining-stacks.js` | `segmentRacks, segmentCarrier, ringWall` |
| Segment casting plant | `public/segment-plant.js` | `castingPlant, castingRate` |
| Turn, slide, zoom and fly-to controls | `public/scene-controls.js` | `sceneControls, zoomAbout, pickPoint` |
| Cutterhead | `public/cutterhead-model.js` | `buildHead` |
| Wash plant and bucket elevator | `public/mallon-wash-plant.js` | `createWashPlant, createSandLift` |
| Tipper, loadout and silos | `public/mallon-loadout.js` | `createLoadout, createSilos` |
| People at work | `public/mallon-crew.js` | `createWorker` |
| Gum trees and garden beds | `public/station-trees.js` | `garden` |
| Reef block | `public/reef-cast.js` | `makeCast` |
| Surveyed ground at Amity | `public/amity-relief.js` | `groundAt` |
| 3D yard scene | `public/amity-yard-3d.js` | `createYard` |
| 3D yard viewer | `public/amity-yard-view.js` | `yardViewer` |
| Current island map, Mallon centred | `public/mallon-route.js` | `islandMap` |
| Amity yard choice and ownership note | `public/amity-hubs.js` | `hubStudies, hubButtons` |
| Small wall pod | `public/brisbane-3d.js` | – |
| Station rail, lift and platform | `public/station-rail.js` | `railway` |
| Featured build card | `public/new-build.js` | `newBuild, buildCard` |
