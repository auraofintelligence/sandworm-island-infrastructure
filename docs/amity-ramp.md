# The Amity boat ramp, as it is today

How the real place was measured, how far to trust it, and why the reef barge lands where it does. The numbers are in `public/ramp-site.js`. `public/ramp-today.js` draws them.

## Where it comes from

| What | Source | Date |
| --- | --- | --- |
| Ground heights | [State of Queensland elevation service](https://spatial-img.information.qld.gov.au/arcgis/rest/services/Elevation/DEM_TimeSeries_AllUsers/ImageServer/info/iteminfo), CC BY-NC | Laser survey, 2022 |
| Seabed | The same map. It fills deeper water with older soundings | Mixed, so survey it again |
| Aerial photo, 10 cm a pixel | [Queensland imagery, Latest State Program](https://spatial-img.information.qld.gov.au/arcgis/rest/services/Basemaps/LatestStateProgram_AllUsers/ImageServer/info/iteminfo), CC BY-NC | Redland, 2022 |
| Who owns it | [State plan L-1-34-19A](https://publications.qld.gov.au/dataset/redland-city-council-l-plans/resource/e80c5046-d357-4d24-992c-63d56cd54dfd): a state boat ramp and jetty that Redland City Council manages | |
| Where the barge goes | Luke, 24 December 2026: the old ramp off the point, where a barge could land and moor | |

Everything is in metres from Luke's reef pin: x east, z south, heights above mean sea level.

## What stands there

- **Public ramp.** Concrete, 8.6 m wide, level at 1.68 m, then down 1 in 9 into the water. Two rows of posts keep boats straight.
- **Old ramp.** Runs off the point between two heaps of rock, just south of west. It falls 1 in 8.6. Fat bollards stand each side of it.
- **Point.** Gravel, about 1.5 m up. A worn concrete edge runs along the south side. A dark slab, some flat blocks and four loose tyres lie on it.
- **Rocks.** 289 of them, each read off the photo with its place, size and colour. Smaller ones between them are filled in.
- **Net, jetty, poles and tables.** Traced from the photo. Pole heights come from their shadows.

## Landing a barge

Along the old ramp, `r` is metres from the lift.

| Tide | Metres above mean sea level | Water's edge at `r` | Bow at `r` |
| --- | --- | --- | --- |
| Lowest | -1.02 | 29.7 | 32.3 |
| Ordinary low | -0.72 | 27.1 | 29.7 |
| Mean | 0.07 | 20.3 | 22.9 |
| Ordinary high | 0.76 | 14.4 | 17.0 |

- The barge is 26 m by 7 m and floats 0.43 m deep empty, 0.60 m loaded. Its bottom rises towards the bow, like a landing craft.
- At each of those tides the hull clears the seabed by 10 cm or more. The one tight spot is the south edge near `r` 19 at high tide, where about 0.2 m³ of rubble would go.
- Seven rocks stand inside the lane. They would move to the heap beside them.
- Mooring posts stand at `r` 33.9 and 42.2, so both pairs stay beside the hull from the lowest tide to an ordinary high one. On a king tide the barge waits.
- The new concrete is 5 m wide and keeps the old slope. It ends past the lowest tide.
- Nothing new stands in the public ramp or the water off it. The barge stays about 14 m from its posts.

## Doing it again

1. `python3 scripts/pack-ramp.py urls` prints four pictures to save. Save heights as PNG, never JPG.
2. `python3 scripts/pack-ramp.py pack FOLDER` writes the ground, the rocks and both photos. It also paints out a parked ute and takes the glare off the gravel and the water.
3. `node --test tests/coast-works.test.cjs` checks the heights, the landing and every load.

For another surveyed site, give it a `survey` in `public/coast-sites.js`. Every height in the scene then comes from it.

## What is a guess

- The bollards, the rope between four of them and the flat blocks. They were only seen from above.
- What the old ramp is made of, and how thick it is.
- Everything the upgrade adds. Sizes are first guesses and nobody has engineered or approved them.
