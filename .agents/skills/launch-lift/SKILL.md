---
name: launch-lift
version: 2
applies: yard
min-lines: 2
proof: launch-lift
description: Launch several tunnels from one yard. Use for any yard with two or more tunnels, turntables, launch shafts or the future self-sinking deck.
---

# One lift, many tunnels

Any yard with two or more tunnels launches from a turning deck **on a lift**.

1. Use `createLift` in `public/launch-lift.js`. It sizes the shaft from the machine, so change the bore, not the circle.
2. The order is fixed: assemble, lower, aim, launch, build a ring. The deck never turns while it moves down or while the machine is leaving.
3. Take each heading from the live route. The deck must point at the station on the map to within 0.1°.
4. Only tunnels that start at this yard can be aimed at.
5. Sand leaves by the ring belt and one fixed bucket elevator, so the plant stays put when the deck turns. The elevator reaches tunnel level, so keep it 25° clear of every tunnel mouth.
6. Rails and the carrier slab go down behind the shield, on the deck and in the tunnel.
7. The **future option** is the whole deck as one large machine that cuts straight down and builds its wall as it sinks. Keep it behind a button marked Future.

Shaft walls, groundwater and the lift need engineering. Say so.

## Changes
- 2: Ring building as the last step, elevator clear of every tunnel, rails laid behind the shield.
- 1: Turning deck on a lift, ring belt, bucket elevator, future self-sinking deck.
