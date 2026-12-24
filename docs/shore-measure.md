# Measuring the Amity shore from space

Beaches move, so the shore on the site is measured from free satellite pictures and carries its dates. Anyone can repeat this and check it.

## The pictures

Sentinel-2 L2A, tile 56JNQ, bands B03 (green), B04 (red) and B08 (near infrared), one pixel every 10 m. Find passes with little cloud at https://earth-search.aws.element84.com/v1 (collection `sentinel-2-l2a`). Contains modified Copernicus Sentinel data 2022 and 2026.

| Then | Now |
| --- | --- |
| 13 August 2022 | 4 November 2026 |
| 23 August 2022 | 5 December 2026 (west of 1.4 km only) |
| | 15 December 2026 |

Dates are in UTC. Each pass is at about 10 am in Brisbane, so the ones logged just before midnight are the next morning there.

## The sums

1. Water index: (green - infrared) / (green + infrared). Above 0 is water. Foam still counts as water, because it is brighter in green.
2. Plant index: (infrared - red) / (infrared + red). Above 0.4 is trees or scrub. Beach sand sits near 0.1.
3. Trace the August 2022 tree line once and smooth it. Every 10 m along it, look straight out to sea and straight inland, and note where each index crosses its line on each date.
4. Use at least two passes for each year, at different tides, and take the average. One pass at one tide can be 10 to 30 m out on a flat beach.

## Is it right?

The 2022 result was compared with the state's aerial photo from July to September 2022, traced by hand. The tree lines agreed to about 5 m on average and 12 m at worst. Treat every distance as good to about 10 m.

## What it found

From Toompany to 1.2 km past the point, August 2022 to December 2026:

| | Town side | Ocean side |
| --- | --- | --- |
| Beach gone | about 3 ha | about 12 ha |
| Trees gone back, average | 24 m | 35 m |
| Trees gone back, most | 56 m | 55 m |
| Water's edge closer, average | about 20 m | 107 m |

The ocean side gained beach again further along. Beaches beside a channel can come and go, so two dates show a change, not a trend. Older passes back to 2016 would show more.

## Putting it on the site

`public/shore-route.js` holds the light lines for maps. `public/shore-data.js` holds the full shore for the 3D scene. `public/images/coast-works/shore-strip.jpg` is the 2022 photo redrawn so its beach meets today's shore. Change all three together, change the dates, then run `node --test tests/shore-line.test.cjs`.

## Photo correction, 24 December 2026

The town side of the 2022 photo was stretched 0.8% north to south, so it sat up to 4 m too far north. Roofs traced there moved with it. Both were put back with z = 1.00803 z + 2.772, then the shore was redrawn at 25 cm a pixel and cut into 128 m squares for the pump scenes.
