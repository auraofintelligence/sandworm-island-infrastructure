# Gumpi and Minjerribah map credits

## Street and island maps

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via [Protomaps](https://protomaps.com/), [Open Database Licence 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Protomaps Basemap 4.14.11 includes Natural Earth. The source archive records the OpenStreetMap snapshot at 19 July 2026, 04:00 UTC. The map layers were clipped, simplified and converted to longitude and latitude. The derived OpenStreetMap data in these files is available under the same ODbL 1.0 licence.

The community map shows the two passenger landings, local road links, nearby places and selected mapped paths. Its shore is a map outline. Surveyed shore levels, legal parking space counts, restrictions, ownership and accessible paths require separate evidence. The point marked Ferry waiting area is adjacent to the vehicle queue.

## Bus stop layer

Contains public sector information licensed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). Source [Queensland Department of Transport and Main Roads, Translink Division, General Transit Feed Specification](https://www.data.qld.gov.au/dataset/general-transit-feed-specification-gtfs-translink), North Stradbroke Island. The 19 August 2026 snapshot covered services to 18 October 2026. Five Dunwich stop names, identifiers and positions were extracted from stops.txt for location context. See [Translink](https://translink.com.au/) for current services.

## Data structure

Each position is [longitude, latitude] in decimal degrees, WGS84. Bounds are [west, south, east, north]. All paths are arrays of points. Land, beach, green and pier polygons use closed rings. Road and ferry route entries are [name, type, path]. Ferry terminals and places use [name, position], bus stops use [name, ID, position] in the source. No parking boundaries are supplied. The smaller-scale island map shows the main island and selected roads. It omits adjacent islands.

## Comparing the approaches

Both traces start at East Coast Road and Yabby Street. One follows Yabby Street and its local service road. The other follows East Coast Road, Bingle Road, Ballow Road and Junner Street. They end on the mapped road centreline next to the two Translink terminal stops. The Junner Street trace follows the inbound branch of the divided road at the roundabout. Map clipping and rounding leave some sub-metre joins.

Summing each segment with a local equirectangular distance formula and mean Earth radius of 6,371,008.8 metres gives about 280 metres to One Mile and 1.23 kilometres to Junner Street. The difference for this common starting point is roughly 950 metres. These numbers describe road lengths. A person on foot may take a different path. The number of people who would drive either route needs counts and local travel information.