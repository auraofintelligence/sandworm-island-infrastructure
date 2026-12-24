# The concrete plant and the bus depot, as they are today

How the two Dunwich yards were modelled, how far to trust them, and how to do another site the same way.

## Where it comes from

| What | Source | Date |
| --- | --- | --- |
| Aerial photo, 10 cm a pixel | [Queensland imagery, Latest State Program](https://spatial-img.information.qld.gov.au/arcgis/rest/services/Basemaps/LatestStateProgram_AllUsers/ImageServer/info/iteminfo), CC BY-NC | Redland 2022, flown 24 July to 12 September 2022 |
| Bare ground heights | State of Queensland elevation service, CC BY-NC | 2022 laser survey |
| Lot lines and addresses | Queensland Spatial Cadastre, CC BY 4.0 | `public/depot-parcels.json` |

Everything is in the island frame of `public/tunnel-plan.js`: metres, x east, z south.

## Doing it again, or for another site

1. Add the site to `SITES` in `scripts/pack-site.py`.
2. `python3 scripts/pack-site.py urls` prints the pictures to save. Save heights as PNG, never JPG.
3. `python3 scripts/pack-site.py grid FOLDER plant 1190 -2005 1270 -1925 close.jpg 2` draws a close-up with a metre grid. Read the corners of roofs, walls and heaps off it and put them in `public/town-sites.js`.
4. `python3 scripts/pack-site.py pack FOLDER` writes the ground, the trees and the photo.
5. `node --test tests/dunwich-yards.test.cjs`.

## Heights from shadows

A shadow is as long as the thing is tall, times a number that is the same across the photo. That number comes from something of known height.

| Yard | Measured on | Shadow for each metre of height | Sun |
| --- | --- | --- | --- |
| Bus depot | Buses, about 3.1 m tall, shadows 2.5 m | 0.83 m | 28° east of north |
| Concrete plant | Concrete trucks, about 3.7 m tall, shadows 2.7 to 2.9 m | 0.75 m | 17° east of north |

The silo's shadow is about 15 m long, so the silo is about 19 m tall. Heights could be a metre out. The silo could be two, because its foot is hard to see.

## What is measured, and what is not

- **Measured off the photo:** outlines of roofs, walls, heaps, fences, buses and trucks, good to about 20 cm.
- **Worked out from shadows:** heights of roofs, the silo and the poles.
- **Drawn from what plants usually have:** silo legs, ladder, hopper, belt, doors, windows and the backs of buildings. The photo cannot see them.
- **A guess:** how the day runs, which way the buses turn, and where the gate opens. We have not been inside either yard.
- **Left out:** a home beside the bus depot. Bush covers it in our copy of the photo.
- **Moved:** the five buses, one concrete truck and one loader drive in the story, so they were painted out of the photo.

## Room for something new

Counted every half metre inside the lot. Vehicles can move, so they do not count.

| | Concrete plant, Lot 137 | Bus depot, Lot 99 |
| --- | --- | --- |
| Lot | 2,972 m² | 3,890 m² |
| Roofs, walls, heaps and plant | 600 m² | 560 m² |
| Under trees | 360 m² | 190 m² |
| Open ground | 2,020 m² | 3,160 m² |
| Widest clear circle | 23 m | 40 m |
| Ground above the sea | 14 to 20 m | 4 to 5 m |

The turning lift for the 4.5 m machine is 34 m across. It fits in the bus yard once the buses are out. It does not fit at the concrete plant without moving something.
