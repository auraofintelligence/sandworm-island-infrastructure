---
name: launch-lift
version: 3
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
5. **Sand always has a way out**, from the first metre. Tunnel roof belt, cross belt and chute beside the mouth, ring belt under the deck, bucket elevator, wash plant. A side belt on the deck does the job until the roof belt is long enough. Nothing crosses the deck, so segments can go in while sand comes out.
6. The elevator stands in its own hole, drilled before the shaft, so a self-sinking deck has a way out too. The shaft wall is open to it. Keep it 25° clear of every tunnel mouth.
7. The crane stands still beside the shaft. Only its hook moves. Never let a crane slide over ground that a cutaway removes.
8. A cutaway takes out a wedge, not half the yard. Use `cutOf` in `amity-yard-3d.js`: it leaves the crane standing on solid ground and faces the elevator.
9. Rails and the carrier slab go down behind the shield, on the deck and in the tunnel.
10. The **future option** is the whole deck as one large machine that cuts straight down and builds its wall as it sinks. Keep it behind a button marked Future.

Shaft walls, groundwater and the lift need engineering. Say so.

## Changes
- 3: Whole sand route on show, elevator in a pre-drilled hole, crane that stands still, wedge cutaway.
- 2: Ring building as the last step, elevator clear of every tunnel, rails laid behind the shield.
- 1: Turning deck on a lift, ring belt, bucket elevator, future self-sinking deck.
