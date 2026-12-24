---
name: sites-and-coast
version: 2
applies: yard
description: Check the land and the coast before designing on them. Use for lots, access, ground heights, waterways, neighbours, pump sites, sand movement and evidence.
---

# Start with the site

Read the existing site model and its tests. For Amity start with public/amity-network.js, amity-surroundings.js, amity-relief.js and amity-yard.js. Identify the site evidence, dates, coordinate units and missing measurements. Keep proposed works and later uses conditional.

0. For a new yard, check the ground first. Open `tunnel-studio.html?layer=heights`, or call `flat()` and `pad()` from `public/island-heights.js`. Say how high the yard is, how far it falls and how much sand levelling it would move. `docs/island-heights.md` says what it leaves out.
1. Show north, scale and the connected parcel on georeferenced imagery. Exclude detached pieces, concave gaps and unavailable uses. Check actual street frontage, gate access, neighbouring homes, waterways, vegetation, shoreline and existing recreation. Record ground coverage and elevation range across the works. Report missing survey data explicitly.
2. Select the first drive. Sample the actual trace at the entrance and one metre along it. Use its north bearing and level to position the pit, launcher, full rotation envelope, transfer and fixed conveyor. Only index connected drives. Check every degree of rotation and the transition across north. Free rotation must preserve the route.
3. Compare layouts for the shortest practical material path. Check whole footprints, clearances, vehicle turning and entry, wet handling, water return, casting, storage, dispatch and recovery. Reject conflicts and incomplete evidence. Keep a blocked layout visible with the reason. Separate construction from possible later uses.
4. Keep every yard, truck track and later use inside the area Luke has marked. Keep plant as far from creeks and wetlands as the site allows, and say how far that is. At Reserve South the area is `reservePlan` in `public/amity-layout.js` and plant stays at least 100 m from Wallum Creek. A design distance is not an approved setback, so point people to the council overlays.
5. For pumps, distinguish intake, plant, pipeline and outlet using operator evidence. Show both tidal phases through the same channel. Distinguish possible wave-driven transport from measured rates. Check each overlay against the imagery on phone and desktop.
6. Run `node --test tests/amity*.test.cjs tests/yard-launcher.test.cjs`, then `npm test` and `npm run check`. Review the actual animation, including reduced motion. Never imply survey accuracy, approval or engineering certification.

## Continuous evolution

Turn each missed condition into a failing regression test before fixing it. For yards read `yards-3d` next. For a terminal, pump or other small coast station read `coast-works`. Perturb the geometry or input evidence to demonstrate that the check detects a real failure. Keep one valid comparison case. Document why a redundant check can be retired and which coverage remains. Carry lessons to the next yard, pump station or simulation. Record public changes with `node scripts/page-history.mjs --message "Describe the change"` before the final checks.

## Changes
- 2: Check a yard against the island heights before drawing it.
- 1: Site and coast evidence, split from the old single skill.
