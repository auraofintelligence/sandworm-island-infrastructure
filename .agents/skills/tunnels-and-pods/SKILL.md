---
name: tunnels-and-pods
version: 2
applies: tunnel
description: Choose a tunnel size, track or pod. Use for bores, wall pods, large pods, freight, containers and passenger vehicles.
---

# Match the pod to the bore

| Bore | Pods |
| --- | --- |
| 1 to 4 m | Small pods that ride on the tunnel wall |
| 4.5 m | Large pods: a shipping container on an electric carrier, or a passenger pod of the same size |

1. Wall pods are for small bores only. Never put them in a 4.5 m tunnel.
2. Check the clear space inside the lining, not the cut size. A standard container is 2.44 × 2.59 m, so its corners need a circle of about 3.56 m before any gap. Show the gap at the corners.
3. Track, pod and lining share one bore value. Never type it in two places.
4. A tunnel wall is rings of six segments: two narrow, four wide. A ring is 1.5 m long in the 4.1 m main tunnel, and smaller bores keep the proportions. Take both from `mallon-production.js`.
5. The cutter is a little wider than the wall, 14 ft to 13.5 ft. A tail skin covers the bay where the next ring goes in, so open sand never shows there.
6. `public/tunnel-track.js` and `public/brisbane-3d.js` are two pod systems. Say which one a scene uses.

## Changes
- 2: 1.5 m rings of six segments, a cutter wider than the wall, and a tail skin.
- 1: Wall pods for small bores. Large container and passenger pods for 4.5 m.
