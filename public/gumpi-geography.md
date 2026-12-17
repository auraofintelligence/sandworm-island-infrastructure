# Gumpi and Minjerribah map credits

## Street and island maps

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via [Protomaps](https://protomaps.com/), [Open Database Licence 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Protomaps Basemap 4.14.11 includes Natural Earth. The source archive records the OpenStreetMap snapshot at 19 July 2026, 04:00 UTC. The map layers were clipped, simplified and converted to longitude and latitude. The derived OpenStreetMap data in these files is available under the same ODbL 1.0 licence.

The community map shows the two passenger landings, local road links, nearby places and selected mapped paths. Its shore is a map outline. Surveyed shore levels, legal parking space counts, restrictions, ownership and accessible paths require separate evidence. The point marked Ferry waiting area is adjacent to the vehicle queue.

## Mallon North

The centred concept follows [Lot 2 on D90450](https://spatial-gis.information.qld.gov.au/arcgis/rest/services/PlanningCadastre/QSCF_LandParcelPropertyFramework/MapServer/120/query?where=lotplan%3D%272D90450%27&outFields=lotplan%2Ctenure%2Cstatedarea&returnGeometry=true&outSR=4326&geometryPrecision=7&f=geojson) in Queensland’s cadastral mapping. The record lists Reserve tenure and a stated area of 45,560 m². The outline in `mallon-parcel.js` uses longitude and latitude rounded to seven decimal places. The site model projects those points into local metres, then calculates the centre from the polygon area. This produces a small difference from the stated area.

The [mapped road parcels](https://spatial-gis.information.qld.gov.au/arcgis/rest/services/PlanningCadastre/QSCF_LandParcelPropertyFramework/MapServer/145/query?objectIds=539974,540078,540424,540473,540328,540437,540470&outFields=feat_name,alias_name&returnGeometry=true&outSR=4326&f=geojson) meet the site at Mallon Street and Mitchell Crescent. Approximately 13 m of the short north-west edge adjoins Finnegan Street directly. Another 35 m meets the junction with Mitchell Crescent. The displayed road centrelines come from OpenStreetMap via Protomaps. The driveway widths, road markings, pedestrian link, gates and plant layout are proposals.

Source © State of Queensland 2026, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Queensland Spatial Cadastre, land parcel and road layers 120 and 145, accessed 17 December 2026. The earlier North outline and the South outline reproduce approximate Google Maps sketches. This study has no title search, boundary survey or confirmed access. Distances to the mapped edge do not establish clearance to buildings, trees or roots.

## Bus stop layer

Contains public sector information licensed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). Source [Queensland Department of Transport and Main Roads, Translink Division, General Transit Feed Specification](https://www.data.qld.gov.au/dataset/general-transit-feed-specification-gtfs-translink), North Stradbroke Island. The 19 August 2026 snapshot covered services to 18 October 2026. Five Dunwich stop names, identifiers and positions were extracted from stops.txt for location context. See [Translink](https://translink.com.au/) for current services.

## Data structure

Each position is [longitude, latitude] in decimal degrees, WGS84. Bounds are [west, south, east, north]. All paths are arrays of points. Land, beach, green and pier polygons use closed rings. Road and ferry route entries are [name, type, path]. Ferry terminals and places use [name, position], bus stops use [name, ID, position] in the source. No parking boundaries are supplied. The smaller-scale island map shows the main island and selected roads. It omits adjacent islands.

## Comparing the approaches

Both traces start at East Coast Road and Yabby Street. One follows Yabby Street and its local service road. The other follows East Coast Road, Bingle Road, Ballow Road and Junner Street. They end on the mapped road centreline next to the two Translink terminal stops. The Junner Street trace follows the inbound branch of the divided road at the roundabout. Map clipping and rounding leave some sub-metre joins.

Summing each segment with a local equirectangular distance formula and mean Earth radius of 6,371,008.8 metres gives about 280 metres to One Mile and 1.23 kilometres to Junner Street. The difference for this common starting point is roughly 950 metres. These numbers describe road lengths. A person on foot may take a different path. The number of people who would drive either route needs counts and local travel information.
