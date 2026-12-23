# Worklist

Made by `node scripts/worklist.mjs`. Do not edit by hand.
Pick one line, do one place, then follow [add-or-change-a-part](.agents/skills/add-or-change-a-part/SKILL.md).

## Yards

- [ ] **Mallon North yard**
  - Put the launch deck on a lift. Three lines meet here.
  - launch-lift 0 → 1: Turning deck on a lift, ring belt, bucket elevator, future self-sinking deck.
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.
  - yards-3d 0 → 1: 3D first, on surveyed ground with the aerial photo, trees, real machines and a cutaway.
- [ ] **Mallon South yard**
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.
  - yards-3d 0 → 1: 3D first, on surveyed ground with the aerial photo, trees, real machines and a cutaway.
- [ ] **Flinders HQ yard**
  - Flat plan only. Build it with the 3D yard scene.
  - launch-lift 0 → 1: Turning deck on a lift, ring belt, bucket elevator, future self-sinking deck.
  - sites-and-coast 0 → 1: Site and coast evidence, split from the old single skill.
  - yards-3d 0 → 1: 3D first, on surveyed ground with the aerial photo, trees, real machines and a cutaway.
- [ ] **Industry Court yard**
  - Flat plan only. Build it with the 3D yard scene.
  - sites-and-coast 0 → 1: Site and coast evidence, split from the old single skill.
  - yards-3d 0 → 1: 3D first, on surveyed ground with the aerial photo, trees, real machines and a cutaway.
- [ ] **Bus depot yard**
  - Flat plan only. Build it with the 3D yard scene.
  - sites-and-coast 0 → 1: Site and coast evidence, split from the old single skill.
  - yards-3d 0 → 1: 3D first, on surveyed ground with the aerial photo, trees, real machines and a cutaway.

## Stations

- [ ] **One Mile, Junner and Mallon stations**
  - Station pods and tunnel wall pods are two different designs. Choose one for small bores.
  - stations-3d 0 → 1: Shared rail and platform parts, doors that line up, full names, boarding people can play.
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.
  - tunnels-and-pods 0 → 1: Wall pods for small bores. Large container and passenger pods for 4.5 m.
- [ ] **Any Straddie or Bay Islands station**
  - stations-3d 0 → 1: Shared rail and platform parts, doors that line up, full names, boarding people can play.
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.

## Maps

- [ ] **Tunnel Studio**
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.
- [ ] **Travel times and business routes**
  - Still reads the old V11 route.
  - island-maps 0 → 1: Centred Mallon everywhere. Amity shows both yards.

## Animations and 3D scenes

- [ ] **Tunnel lining factory**
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.
- [ ] **Flinders wash plant**
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.
- [ ] **Bay Islands service tunnel**
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.
  - tunnels-and-pods 0 → 1: Wall pods for small bores. Large container and passenger pods for 4.5 m.
- [ ] **Bay Islands subway map**
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.
- [ ] **Tunnel machine cutaway**
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.
  - tunnels-and-pods 0 → 1: Wall pods for small bores. Large container and passenger pods for 4.5 m.
- [ ] **Tunnel machine cameras**
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.
- [ ] **Cutterhead gallery**
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.
- [ ] **Gravity batteries**
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.
- [ ] **Brisbane branches and fleet**
  - Main lines are 4.5 m but use wall pods. Build the large container and passenger pods.
  - tours-and-simulations 0 → 1: One clock, play, pause and slider, named steps, reduced motion, shared 3D parts.
  - tunnels-and-pods 0 → 1: Wall pods for small bores. Large container and passenger pods for 4.5 m.

## Old parts still in use

- [ ] `public/amity-network.js` uses `straddieStart`. Use `islandMap`. Old V11 map, before Mallon was centred.
- [ ] `public/business.js` uses `straddieStart`. Use `islandMap`. Old V11 map, before Mallon was centred.
- [ ] `public/island-yards.js` uses `straddieStart`. Use `islandMap`. Old V11 map, before Mallon was centred.
- [ ] `public/mallon-yard.js` uses `straddieStart`. Use `islandMap`. Old V11 map, before Mallon was centred.
- [ ] `public/page-directory.js` uses `straddieStart`. Use `islandMap`. Old V11 map, before Mallon was centred.
- [ ] `public/station-storage.js` uses `straddieStart`. Use `islandMap`. Old V11 map, before Mallon was centred.
- [ ] `public/tbm-control.js` uses `straddieStart`. Use `islandMap`. Old V11 map, before Mallon was centred.
- [ ] `public/travel-routes.js` uses `straddieStart`. Use `islandMap`. Old V11 map, before Mallon was centred.
- [ ] `public/tunnel-studio.js` uses `straddieStart`. Use `islandMap`. Old V11 map, before Mallon was centred.
- [ ] 28 files load under more than one `?v=` tag, so phones fetch them twice. Remove the tags: `brisbane-3d.js`, `gumpi-bid.css`, `gumpi-bid.js`, `island-dispatch.js`, `island-draft.js`, `loop-supply.js`, `mallon-campus.js`, `mallon-haul.js`, `mallon-layout.js`, `mallon-production.js`, `mallon-route.js`, `mallon-workshop.js`, `mallon-yard.css`, `page-directory.js`, `pod-service.js`, `section-inspect.js`, `section-lining.js`, `section-path.js`, `site.css`, `smbi-corridor.js`, `station-axis.js`, `station-export.js`, `station-north.js`, `straddie-start.js`, `tour-scenes.js`, `tunnel-concept.js`, `tunnel-ground.js`, `tunnel-plan.js`.

## Up to date

- Amity · 82 Claytons Road
- Amity · Reserve South
- Journey map
- Command centre map

## Skills

| Skill | Version | Use it when |
| --- | --- | --- |
| [add-or-change-a-part](.agents/skills/add-or-change-a-part/SKILL.md) | 1 | What to do when you make a better part, design or process. Use when adding a machine, replacing an older version, or learning something the next yard, station or animation should have. |
| [island-maps](.agents/skills/island-maps/SKILL.md) | 1 | Draw routes, yards or stations on any island map. Use for the home map, journey map, Tunnel Studio, command centre and coverage maps. |
| [launch-lift](.agents/skills/launch-lift/SKILL.md) | 1 | Launch several tunnels from one yard. Use for any yard with two or more tunnels, turntables, launch shafts or the future self-sinking deck. |
| [sites-and-coast](.agents/skills/sites-and-coast/SKILL.md) | 1 | Check the land and the coast before designing on them. Use for lots, access, ground heights, waterways, neighbours, pump sites, sand movement and evidence. |
| [stations-3d](.agents/skills/stations-3d/SKILL.md) | 1 | Build or change a station. Use for platforms, boarding, pods at a platform, station roofs and station names. |
| [tours-and-simulations](.agents/skills/tours-and-simulations/SKILL.md) | 1 | Make or change a guided tour, animation or simulation. Use for anything that plays, scrubs or moves. |
| [tunnels-and-pods](.agents/skills/tunnels-and-pods/SKILL.md) | 1 | Choose a tunnel size, track or pod. Use for bores, wall pods, large pods, freight, containers and passenger vehicles. |
| [yards-3d](.agents/skills/yards-3d/SKILL.md) | 1 | Build or change a construction yard. Use for any yard, plant layout or yard animation. Every yard is a real 3D scene, never only a drawing. |

## Parts

| Part | File | Make it with |
| --- | --- | --- |
| Turning launch lift | `public/launch-lift.js` | `createLift` |
| Tunnel machine | `public/garden-machine.js` | `parkedTBM` |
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
