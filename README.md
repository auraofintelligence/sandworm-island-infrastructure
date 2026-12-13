# Sandworm Subterranean Systems | Island infrastructure edition

New independent site prepared for Cloudflare, preserving the original GitHub Pages edition on main. Island infrastructure revision 13 December 2026.

17 chapters including the six-page Gumpi case, licence, cost and material scenario calculators, robotic aquaculture and off-world construction analogue research, selected existing raster concept artwork and a PNG favicon, responsive navigation, footer chapter links, previous/next and return to top. No accounts, backend or telemetry. The 3D viewer serves its own copy of Three.js. This is not an approved engineering design.

## Gumpi ferry terminal business case

Start at public/gumpi.html. Six linked pages cover the offer, design, access, local production, costing and schedule of evidence checks. The ferry case uses site photographs. The homepage sprite sheet is navigation artwork.

The four field photographs are from the Gumpi Open Data Lab, captures 1, 13, 15 and 33 on 7 June 2026. Use full 2:1 originals only inside the 360° viewer in public/gumpi-360.js. Its opening angles and horizon settings are for viewing. Use the ordinary consultation board photograph for social previews. Do not use panorama crops, flat thumbnails, image links or CSS backgrounds. Test drag, pinch, zoom, reset, expanded mode and the software renderer after changing the viewer.

The $41 million figure is the published City Deal commitment. This project makes no fixed-price offer. Package inputs are deliberately blank until measured or assigned an explicit working basis. Saved JSON stays with the user. Keep personal or commercially restricted details out of public submissions.

Run `node --test tests/*.cjs` to check the panorama rules, costing and staffing. When editing the register, update gumpi-evidence.html and gumpi-register.csv together. Check the Cloudflare production branch before changing deployment configuration.

## Gumpi station viewer

Open public/gumpi-stations.html on a local HTTP server. The site parameter accepts one, junner, mallon or north. Start at `gumpi-stations.html?site=junner&design=government` for the government surface layout and proposed underground connection. Choose Plan to compare the drawing, then Station cutaway for the train under the forecourt. Rail route shows how both ends curve inland. Passage follows the walk from the passenger hall to the platform. One Mile and both Mallon Street models accept `design=shelter`, `design=verandah` and `design=market`. The camera, passengers, trains and lift keep their positions when the building changes. Use Plan and Lift solar roofs to inspect the car spaces. Use Lift for the stair section.

The four -site.webp images come from the interactive models. The earlier One Mile entrance illustration is an AI concept informed by Luke’s Yabby Street aerial and street views. The aerials and the 13 December 2026 Google Maps measurements supplied by Luke inform the footprints. The land, vegetation, vehicle paths and station geometry in 3D are schematic. The site map keeps Luke’s outlines separate from the existing roads. The two parking footprints are alternatives. See evidence item 22 for the checks before pricing.

Check station-parking.js alongside station-capacity.js and the input defaults on the access page when changing a proposed layout. The south model counts 12 rows of 26 positions, the north model 12 rows of 42. Each row includes a clear strip beside an access bay. The shared platform and vehicle animation use station-rail.js and station-life.js. Three.js r160 is distributed under public/three-LICENSE.txt.

### Reusing a station and checking scale

Keep each site in metres with the lift and stair opening in the same place for every variation. The three surface options share the railway, passengers and clock. Give each additional design a permanent URL key in station-viewer.js, a matching button in gumpi-stations.html and a group in the corresponding surface builder's options array. Compare the new group from the same cameras. Keep the original design accessible for side-by-side review.

Junner Street uses the 2,048 × 1,448 Queensland concept sheet supplied by Luke. The at(u,v) transform in junner-site.js maps sheet pixels to local metres around (1161, 836), with +x up the sheet and +z to the right. The aerial shoreline match gives about 3.2 px/m. Two separate checks give 499/158.8 and 436/131.8 px/m. Replace that calibration with surveyed controls when available and recheck the shaft, kerbs and footprint against the updated sheet. The current drawing puts opposite corners of the hall and canopy at (1190,905) and (1246,760), or roughly 17.5 × 45.3 metres.

One Mile uses the north-up 1,920 px Yabby Street reference with the ferry pontoon at (342, 530). The model traces the point, tidal inlet, boat ramp and two club jetties at roughly 11.6 px/m. The shoreline, access and station pad stay fixed when the roof changes. Use `&view=plan`, `&view=ramp`, `&view=club`, `&view=terrace` and `&view=bank` to inspect the site. Replace the estimated 3 to 4 m cemetery bank, uninscribed markers and club details with surveyed data when available. The model does not locate individual burials.

The Junner Street approach curves and the roughly 9 m rise towards Bayly Street illustrate Luke’s marked-up images. Use the aerial and street views for context. Replace elevations, buildings, the illustrative island bends and passage length with survey and route data before pricing. The URLs accept `&view=route`, `&view=section`, `&view=bayly`, `&view=cliff` and `&view=passage` at Junner Street. The straight section stays on land. The approaches extend below local shallows, with no bathymetry or cover model. The route test measures curvature and samples a rigid 40 ft high cube across both turns, and the traffic test samples the vehicle envelopes over a full animation cycle.

All four sites accept `&view=bores`. The single running tunnel has a short platform tunnel beside it at stops. Edit station-profile.js for the common trial dimensions, then check the end section, rail doors, passenger headroom and lift connection. The 4 m inside diameter rounds up the 3.782 m diagonal of a standard box on a trial 300 mm carrier. Junner uses a separate 4.30 m running bore and retains the 4 m platform bore. The viewer and fit check share junner-path.js with 90 m straight, 24 m transitions, 150 m radius curves and an 8.6 m trial pivot span. The static check uses a 2.438 × 2.896 × 12.192 m high cube on a 300 mm carrier with the rail 1.598 m below the bore centre. The retractable sill is illustrative. Tunnel Studio accepts `?guide=junner` to overlay the same horizontal alignment for comparison without editing saved lines or counting the guide in material estimates. Obtain supplier dimensions and check the moving vehicle envelope, track, lining, separation, passenger circulation, emergency access and geology before adopting dimensions or costs. The platform ceiling is 2.4 m high in the model. The cut at the train nose is a viewing plane.

Keep the government version intact. junner-berths.js contains the three ramps, public jetty and new passenger pontoon. junner-hall.js describes the proposed pavilion within the hall footprint. The roof treatment, illustrative vessels, landscaping detail and train station are visual proposals. Check the Plan view against the [Queensland plan](https://www.yoursay-projects.tmr.qld.gov.au/download_file/view/7051/1554#page=3) and refresh the corresponding 3D still when a layout changes. Test navigation from the station gallery, return link and mobile camera controls. Run `node --test tests/*.cjs` before deployment.

## Deploy

Cloudflare Workers static assets: connect this repository and select branch `cloudflare-first-principles`, use the included wrangler.jsonc, no build step, deploy command `npx wrangler deploy`. Alternatively Cloudflare Pages: select this branch, no framework or build command, output directory `public`. Do not change the original GitHub Pages source branch.

## Sources

See public/sources.html. Public primary and independent estimates are distinguished. All alternative costs are illustrative until validated.

## Licence

Strange But True Public Source Licence, see LICENCE.md. Original work copyright 2026 Luke Nathan Hayes / Strange But True / Aura of Intelligence. Third-party references retain their rights.

Engineering specifications have not yet been developed. Do not add schematic drawings or SVG assets to this edition.
