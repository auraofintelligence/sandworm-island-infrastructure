# Sandworm Subterranean Systems | Island infrastructure edition

[Open the visual command centre](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/command-centre) · [Run the Dunwich trial](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/tunnel-studio?start=straddie&service=stages)

The Gumpi ferry terminal upgrade anchors this independent Cloudflare edition. The original GitHub Pages edition stays on main. Island infrastructure revision 15 December 2026.

17 chapters including the six-page Gumpi case, licence, cost and material scenario calculators, robotic aquaculture and off-world construction analogue research, selected existing raster concept artwork and a PNG favicon, responsive navigation, footer chapter links, previous/next and return to top. No accounts, backend or telemetry. The 3D viewer serves its own copy of Three.js. This is not an approved engineering design.

## One more song

[Try the story game](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/possibilities) or [start with your own idea](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/possibilities#own). Five fictional scenes connect the ferry, public design, everyday support, learning and recovery. Change a scene, play eight notes, imagine a later generation and save an independent copy. The starting scene, words and tune travel together in a JSON file. Browser saves stay on that browser profile. The game also works silently.

The game uses public/possibilities.html, possibilities.css, possibilities-data.js and possibilities.js. Its examples are original adaptations of ideas from Luke Hayes’s proposals. The writing and audio tools run on the device. The page has no booking, help request or voting service.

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

All four sites accept `&view=bores`. The single running tunnel has a short platform tunnel beside it at stops. Edit station-profile.js for the common trial dimensions, then check the end section, rail doors, passenger headroom and lift connection. The 4 m inside diameter rounds up the 3.782 m diagonal of a standard box on a trial 300 mm carrier. Junner uses a separate 4.30 m running bore and retains the 4 m platform bore. The viewer and fit check share junner-path.js with 90 m straight, 24 m transitions, 150 m radius curves and an 8.6 m trial pivot span. The static check uses a 2.438 × 2.896 × 12.192 m high cube on a 300 mm carrier with the rail 1.598 m below the bore centre. The retractable sill is illustrative. The freight trial stays in the station model. Obtain supplier dimensions and check the moving vehicle envelope, track, lining, separation, passenger circulation, emergency access and geology before adopting dimensions or costs. The platform ceiling is 2.4 m high in the model. The cut at the train nose is a viewing plane.

Keep the government version intact. junner-berths.js contains the three ramps, public jetty and new passenger pontoon. junner-hall.js describes the proposed pavilion within the hall footprint. The roof treatment, illustrative vessels, landscaping detail and train station are visual proposals. Check the Plan view against the [Queensland plan](https://www.yoursay-projects.tmr.qld.gov.au/download_file/view/7051/1554#page=3) and refresh the corresponding 3D still when a layout changes. Test navigation from the station gallery, return link and mobile camera controls. Run `node --test tests/*.cjs` before deployment.

## Tunnel Studio

The Gumpi ferry terminal upgrade is the starting case for the simulation. Keep One Mile for the Flyer, rebuild Junner Street for SeaLink and connect both to the proposed solar park-and-ride at Mallon Street. The [Dunwich loop trial](public/tunnel-studio.html?start=straddie&service=stages) runs the entire local circuit first. A completed drawing is only a connectivity check. Continue to the hypothetical island network only by explicitly assuming the trial succeeds. Votes, demand and other construction rules apply after the loop. Keep the editable full island map separate from the trial and avoid implying the loop has funding or approval.

Studio and command centre links resume the island draft automatically, starting from Straddie Subway V11 on a new browser. Earlier Studio drafts stay available separately. Use **View original V11 copy** or [open a fresh V11 copy](public/tunnel-studio.html?start=original) to see it again without replacing a saved draft. The copy stays separate until you choose **Use as draft**. **Find a station** centres a marker without extending the line. The 74 markers include shared stops on different lines. Select a station and choose **Link to another line** to create an independent connection with matching endpoints. The [Adder Rock link](public/tunnel-studio.html?start=straddie&view=adder-link) uses the hand-drawn route with two trial bends.

[Compare junctions](public/tunnel-studio.html?start=straddie&service=junctions) runs the current routes with the same parties for each design. A transfer waits for a free cart on the outgoing branch. A merge takes a shared slot and assumes a connector where levels differ. For up to ten busy junctions, the model prices all combinations and replays lower-cost candidates in order until the P95 target holds at every active junction for both days. Larger maps use a site-by-site choice and a combined retest. Queue timing can change decisions downstream. Use the 15-second comparison to test sensitivity. Costs are arbitrary index points and durability is a hypothetical equipment renewal interval.

V10 treats zero as trial mean sea level. One Mile and Junner Street share −25 m. Previously drawn offsets are provisional until edited. A positive displayed height uses a negative internal `depth` for compatibility with projection, travel and old files. `levelSet` distinguishes a deliberately chosen level. The profile draws the zero datum, without surveyed ground or seabed.

The starting map lives in `public/straddie-start.js`. Keep the hand-edited points and depths when updating labels. Camp access references in `public/beach-access.js` measure coverage independently of the station list.

Open public/tunnel-studio.html. The 3.33 km Gumpi example follows the six station and six bend markers in the latest north-up aerial reference. Locations are approximate and depths are editable assumptions. Surface and tunnel coincide in this view. Drag a depth profile point vertically or use the 1–100 m slider. In Move mode, drag a station label or surface handle across the map. View 3D tilts the camera and shows the surface above the tunnel. Drag a lower dot to change depth when the two handles are separated. Saved drafts retain their view. Add ?view=top to open the satellite view from above or ?view=depth for the earlier tilted ×6 display.

At close zoom, Satellite streams Queensland Latest State Program aerial photography across the island. The finest requests sample about 10 cm per pixel. Actual detail and dates vary. This layer is licensed for non-commercial use. Requests reveal the geographic grid cells being viewed. Use ?imagery=local for offline viewing or sensitive areas. A link ending in ?view=top&at=153.4031819,-27.493342,7.8 centres One Mile at 7.8 screen pixels per metre without replacing the draft.

The offline base covers the whole editable island area with the native 2017 Queensland QSat mosaic. Studio loads visible PNG tiles from public/images/qsat and uses separate overviews at wider scales. The 10 × 21 grid covers 10,240 × 21,504 source pixels plus overlapping edges. Run scripts/fetch-qsat.ps1 in PowerShell 7 to fetch missing tiles. See public/qsat-credits.txt for attribution and licence.

The route follows the editable stations and bends, including both sides of Junner Street. Select any map point and press Delete, or use Delete station or Delete bend in the controls. Undo restores the point. Older drafts and links keep the positions and depths of their points. Studio ignores the former fixed station curves and recalculates length and excavation from the editable route. Load Gumpi loop replaces the active line and can be undone.

Open Tunnel Studio with ?view=loop to edit the current draft from above. Empty drafts stay empty until you draw or choose Load Gumpi loop. Old ?guide=junner links also open this view. Tap a point for Delete bend or Delete station directly on the map. Undo restores it. View 3D uses the same edited points and depths. The minimum radius is measured from the active line.

Select a station and choose Start a line here to copy its coordinates and depth into a separate line. Add stations on the map or select a town or existing station from the list. These are independent copies. Town markers are approximate. Names and coordinates are present in saved drafts, links and downloaded files.

### Mallon liner supply and loop timing

The Dunwich trial reads the last pilot liner settings applied or selected in Mallon’s 3D yard on this browser. Reload yard settings to pick up later changes. The loop uses the mapped length, Studio cut diameter and dry density, and the yard’s ring geometry and production equipment. The yard clock and existing stock stay separate. Adjustments in the trial stay in the tab.

Compare either single drive with two opposing drives from Mallon. The first view simulates both directions. Every installed ring advances its own face. Mixing, mould availability, curing, hoisting, checking, staging, delivery, installation and shared spoil removal determine completion times. The schedule assumes an unconstrained cutter unless an explicit cutting limit is entered. The initial 12 minutes per ring for installation is a scenario input. Curing continues outside shifts. The trial allows external mix supply and assumes staging space beyond the yard’s roller berths can be provided where indicated. It excludes the time and cost of setting up that extra storage. The separate Excavate target does not set the loop pace.

Compare immediate dispatch, the yard’s buffer, a chosen batch or the whole order. The clock includes pre-production, and the readout separates preparation from time at the face. The island comparison starts after the pilot and extrapolates the one-drive average for later lines. Those lengths have no detailed production schedule.

The Dunwich loop supports trips in either direction. The cutting sequence only describes excavation. In the trial, swap the origin and destination or compare the two paths to either landing. Studio’s Pods & electricity view takes the shorter path and assumes the pod returns empty along that same path for the energy estimate.

Station and Studio playback starts with four pods. By demand follows the selected passenger group. The energy comparison always uses the group and the chosen seats per pod.

Excavate runs once along the active line. The slider selects distance, and days use the entered daily advance. The playback speed is for viewing. At completion covers either the active line or the combined project, with one diameter and one set of trial inputs. The 3D centreline length uses true depths even when display depth is exaggerated. Projected energy covers excavation, pumping, movement and feed preparation. New routes use a 14 ft nominal excavation diameter with a 150 ft/day trial rate, the midpoint of the 100–200 ft/day description in [the Steve Davis interview](https://a16z.com/the-boring-company-the-future-underground/). [Prufrock’s one mile per week](https://www.boringcompany.com/prufrock) is a target. Use Prufrock trial changes only diameter and rate. Each machine works an equal share of the distance simultaneously. Calendar days equal total machine-days times seven divided by machine count and work days per week. The rate includes usual operational stops. Launches, relocation and station works are excluded. Loose volume uses the entered percentage increase over the in-place volume. Material examples fill empty fields only. Energy intensities require separate inputs. Dry solids use in-place dry density. Recovery and quartz content are independent percentages. Paving and thermal storage are possible feed allocations before manufacturing losses.

## Deploy

Cloudflare Workers static assets: connect this repository and select branch `cloudflare-first-principles`, use the included wrangler.jsonc, no build step, deploy command `npx wrangler deploy`. Alternatively Cloudflare Pages: select this branch, no framework or build command, output directory `public`. Do not change the original GitHub Pages source branch.

## Sources

See public/sources.html. Public primary and independent estimates are distinguished. All alternative costs are illustrative until validated.

## Licence

Strange But True Public Source Licence, see LICENCE.md. Original work copyright 2026 Luke Nathan Hayes / Strange But True / Aura of Intelligence. Third-party references retain their rights.

Engineering specifications have not yet been developed. Do not add schematic drawings or SVG assets to this edition.

### Visual command centre

Open [Command centre](public/command-centre.html) to jump between the Gumpi proposal, the Straddie map, SMBI services and the Mallon workshop. Map previews use available local drafts and fall back to starting data. Opening a preview does not replace a draft. The workshop comparison uses the current trial length alongside the reference SMBI street mains, excluding individual branches and the passenger subway. The two trials start independently with one matching machine each. The example assumes two deliveries per size per year, 250 cutting days, up to two local drives and four SMBI drives. Output is a capacity scenario. Local fleet output uses one-drive and shared two-drive averages from the liner trial. The launch selection controls the separate loop animation. The model excludes machine transfers, site constraints, downtime, launch and retrieval.
