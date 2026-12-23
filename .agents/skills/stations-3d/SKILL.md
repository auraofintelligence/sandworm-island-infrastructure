---
name: stations-3d
version: 1
applies: station
description: Build or change a station. Use for platforms, boarding, pods at a platform, station roofs and station names.
---

# Stations are 3D

1. Read the station's site first: lot, street, ground height and what is there now.
2. Use the shared rail, platform and crew parts in `system/parts.json`.
3. Platform, floor and pod door line up. Test it.
4. Use Luke's station names in full, on every map and scene. Never rename a station. `tests/amity-names.test.cjs` shows how to hold them.
5. Show boarding as an animation people can play, pause and scrub.

## Changes
- 1: Shared rail and platform parts, doors that line up, full names, boarding people can play.
