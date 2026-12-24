# Sizing the sand pump

How big a pump does each funnel need? These sums sit in `slurry()` in `public/sand-pump.js`. They are first estimates, good enough to pick a size, not to order one.

## What it has to lift

| | Toompany | Amity Point |
| --- | --- | --- |
| Mix | 15% sand by volume in seawater, 1.27 tonnes a cubic metre | same |
| Flow in a 200 mm pipe | 324 m³ an hour, 2.9 m a second | same |
| Sand | 81 m³ an hour | same |
| Straight up | 18 m | 18 m |
| Pipe to the beach | 34 m | 190 m |
| Total head, with friction | 23 m | 29 m |
| Power at the shaft | 43 kW | 54 kW |
| Motor | 55 kW | 75 kW |

## How

1. Too slow and the sand settles. Durand's limit for a 200 mm pipe is about 2.5 m a second, so run 15% above it.
2. Friction is clear water's, plus Durand and Condolios' extra for the sand.
3. Add the lift, the pipe and five bends' worth of losses.
4. Pump efficiency is 60%. Makers quote about 72% on clear water at best, and less with sand or away from the best flow.
5. Pick the next standard motor with a quarter to spare.

## Do the sums match real pumps?

| | Real | These sums |
| --- | --- | --- |
| Gold Coast Seaway bypass, flat out: 1,760 m³ an hour at 40% sand by weight, 1,430 m of 400 mm pipe | 710 kW motor, 585 m³ of sand an hour | 708 kW at the shaft, 601 m³ an hour |
| Gold Coast on a normal day: 1,420 m³ an hour at 31% by weight | 335 m³ of sand an hour | 350 m³ an hour |
| Tweed, each of two pumps: 395 litres a second, 63 m of head | 473 kW | 65% efficient, so 60% here is careful |

The Gold Coast lift (8 m), pipe roughness and pump efficiency (72%) are guesses, so a match this close is partly luck.

## The pump

The maker's selection chart puts 324 m³ an hour at 23 to 29 m between two sizes, the 6/4 and the 8/6. The bigger one turns slower, so sand wears it out less. The scenes draw an 8/6: 1,318 mm long and 1,510 kg without its motor. One works and one waits.

The funnel is not a new idea either. At the Gold Coast, sand and water drop into a sump with a cone bottom that feeds the transfer pump.

## Still open

- Seawater. Each pump needs about 280 m³ an hour. The buried intake is drawn 36 m long. Test how fast this sand lets water through.
- Wear. Find out how long an impeller lasts in this sand.
- Several pumps at once. One 4.5 m tunnel with a load every five minutes brings about 1,430 m³ a day. That feeds one pump for about 18 hours, so pumps along the shore line take turns.

## Sources

- [The Nerang sands bypass system](https://www.pumpindustry.com.au/the-nerang-sands-%E2%80%A8bypass-system), Slurry Systems: 710 kW pump, cone sump, pipe, 0.23 mm sand
- [Technical innovations in the Nerang design](https://swapoff.org/files/allan-thomas-papers/papers/53-technical-innovations-in-the-design-of-the-nerang-sands-bypass-system/), Allan Thomas: flows, sand by weight, pump model
- [Tweed Sand Bypassing, technical information](https://tweedsandbypass.nsw.gov.au/operations/general-information/technical-information.html): slurry pumps, flow and head
- [Warman AH pump brochure](https://www.global.weir/globalassets/resources/product-pdfs/warman/warman-ah-pumps-brochure.pdf), Weir: outline sizes, weights and selection chart

Checked 24 December 2026.
