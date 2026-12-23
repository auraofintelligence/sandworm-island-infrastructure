---
name: add-or-change-a-part
version: 1
applies: none
description: What to do when you make a better part, design or process. Use when adding a machine, replacing an older version, or learning something the next yard, station or animation should have.
---

# Found a better way? Pass it on

**A better part** (a machine, pod, crew, belt)
1. Improve the shared file in `system/parts.json`. Do not make a second version.
2. If you must replace a file, add the old one under `retired`. The check lists every page still using it.

**A better process or rule**
1. Edit the skill. Keep it under 50 lines.
2. Add one to `version` and one line under Changes.
3. Run `node scripts/worklist.mjs`. Every yard, station, map and animation that has not caught up now appears in `WORKLIST.md`.

**Bringing a place up to date**
1. Pick a line from `WORKLIST.md`. Do that one place.
2. Take pictures before and after. Look at both.
3. Set its number in `system/places.json` and run the command again. The check refuses the number if the place does not really use the part.

**A new yard, station, map or animation**
Add it to `system/places.json`. The check fails if a 3D or moving scene is missing.

## Changes
- 1: First version.
