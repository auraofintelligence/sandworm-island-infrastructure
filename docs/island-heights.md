# Island heights and flat ground

The Heights button in Tunnel Studio reads `public/island-heights.bin`. The sums are in `public/island-heights.js` and the card is in `public/heights-panel.js`. Link straight to it with `tunnel-studio.html?layer=heights`, or add `&spot=Reserve%20South` for one of the headquarters ideas.

## What is in the file

- Bare ground heights every 10 m, rounded to 20 cm, from Amity Point to the southern tip. The source is the State of Queensland elevation service, which joins several laser surveys. The Redland survey is from 2022, so the beaches have moved since.
- One byte for every 20 m square: who holds the land (freehold, state, reserve, lease, or a town lot or road), and whether it is national park, a protected wetland or still water.
- Ground under 0.8 m counts as sea, because a big tide covers it.

## How flat ground is found

`flat(size)` tries a square yard at every 20 m. It skips the national park, wetlands of high ecological significance, lakes, swamps, mine ponds, town lots and roads. A place counts as flat when levelling the whole yard means moving less than 1 m of sand, averaged across it. The green shows every place a yard that size could stand. `pad(x, z, size)` measures one yard exactly: its level, how far it falls, how much sand is cut from the high side to fill the low side, and what it would cover.

It does not know about bush, habitat, cultural sites, groundwater, pipes or who would agree. Look at the photo, then ask.

## What it says about the headquarters (24 December 2026)

A 500 m yard fits in only two places outside the park, wetlands and towns: the shelf from the Flinders clearing to the airport (about 170 ha, 54 to 69 m up) and the bush behind Amity (about 4 m up). Reserve South is too small and too low for one.

## Making it again

1. `python3 scripts/pack-heights.py urls` prints 17 map pictures. Save each one as a PNG with the name shown. A browser that centres the picture on black is fine.
2. `python3 scripts/pack-heights.py pack FOLDER` joins them and writes the file.
3. `node --test tests/island-heights.test.cjs` checks known lakes, the airport and the highest dune.

The server only sends pictures, so the height is packed into two colours. Red is the height in 1 m steps. Green is the remainder after dividing by 5.1 m, in 2 cm steps. Together they give the height to 2 cm.
