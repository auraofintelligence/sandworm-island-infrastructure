---
name: tunnels-and-pods
version: 3
applies: tunnel
description: Choose a tunnel size, track or pod. Use for bores, wall pods, large pods, freight, containers and passenger vehicles.
---

# Match the pod to the bore

| Bore | Pods |
| --- | --- |
| 1 to 4 m | Small pods that ride on the tunnel wall |
| 4.5 m | Large pods: a shipping container on an electric carrier, or a passenger pod of the same size |

1. The 4.5 m machine digs every tunnel. Smaller sizes are for comparing. The extra sand is worth having.
2. Wall pods are for small bores only. Never put them in a 4.5 m tunnel.
3. 4.5 m is the cut. The wall is 4.34 m outside and about 3.86 m clear inside. Check the clear space, not the cut. A standard container is 2.44 × 2.59 m, so its corners need a circle of about 3.56 m before any gap. Show the gap at the corners.
4. Track, pod and lining share one bore value. Never type it in two places.
5. A tunnel wall is rings of six segments: two narrow, four wide. A ring is 1.5 m long in the 4.1 m main tunnel, and smaller bores keep the proportions. Take both from `mallon-production.js`.
6. The cutter is a little wider than the wall, 14 ft to 13.5 ft. A tail skin covers the bay where the next ring goes in, so open sand never shows there.
7. `public/tunnel-track.js` and `public/brisbane-3d.js` are two pod systems. Say which one a scene uses.
8. Sand sums come from `public/sand-budget.js`: dug, washed, cast into the wall and left over. No page types its own. The slider is `boreControl`.

## Changes
- 3: The 4.5 m machine digs every tunnel. One place for sand sums, and a size slider.
- 2: 1.5 m rings of six segments, a cutter wider than the wall, and a tail skin.
- 1: Wall pods for small bores. Large container and passenger pods for 4.5 m.
