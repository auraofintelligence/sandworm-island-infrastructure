# Sandworm Island Infrastructure

[Take the island journey](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/island-tour) · [Open the technical command centre](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/command-centre) · [See what changed](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/updates)

What would make everyday life better on Minjerribah (North Stradbroke Island) and the Southern Moreton Bay Islands? Sandworm is an independent proposal for places to meet, local services, transport and work that future generations could inherit. Start with shade at the Gumpi ferry terminal. From there, explore what a local workshop could build, how a town could maintain its services and where excavated material could help restore the coast.

The maps and 3D scenes invite discussion with Quandamooka rights holders, residents and technical specialists. Routes, machines, public works and partnerships are proposals. Each needs its own evidence, community decisions and approvals.

## Explore the proposals

| Start here | What to try |
| --- | --- |
| [Gumpi and Straddie](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/island-tour#ferry) | Compare the landings at One Mile and Junner Street. Follow [eight proposed lines](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/island-tour#straddie) on the island map or edit a copy in [Tunnel Studio](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/tunnel-studio?start=straddie). |
| [Southern Moreton Bay Islands](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/island-tour#bay) | Explore four islands, measure connections on [Bamboo Road](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/smbi#street-study) and ride the [enclosed crew pod](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/island-tour#service/ride) opposite the utilities. |
| [Mallon Street](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/island-tour#site) | Compare the North and South yards, follow lining segments to the launch shed and [watch the conveyor feed the hopper](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/island-tour#dive/hopper). |
| [Island futures](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/island-tour#products) | Explore eleven uses for excavated material, including erosion protection, oyster beds, fish habitat and surf reefs. Compare [energy storage at proposed stations](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/island-tour#power). |
| [Brisbane](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/brisbane-2032#network) | Switch between main, local and service links. Compare [machine sizes](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/island-tour#brisbane/factory), see [personal pods pass](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/island-tour#brisbane/pair) and test the [highway cost target](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/brisbane-2032#benchmark). |
| [Egypt and the Gulf](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/island-tour#export) | Visit real locations through hypothetical projects. Inspect the tandem machine and consider what local crews could teach each other. |
| [Funding](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/business#machine-cost) | Build up costs for Australian fabrication, compare first and repeat machines and explore [community ownership and time](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/island-tour#voice). |

## Where the project lives

- **Current source** — [auraofintelligence/sandworm-island-infrastructure](https://github.com/auraofintelligence/sandworm-island-infrastructure) on `main`. Make changes for the island site here.
- **Live site** — [Cloudflare Workers](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/) serves the files in [public/](public/). The existing Worker name `sandworm-subterranean-systems` keeps shared links working.
- **Original edition** — [sandworm-subterranean-systems](https://github.com/auraofintelligence/sandworm-subterranean-systems) retains its [GitHub Pages site](https://auraofintelligence.github.io/sandworm-subterranean-systems/). Its [cloudflare-first-principles branch](https://github.com/auraofintelligence/sandworm-subterranean-systems/tree/cloudflare-first-principles) preserves an earlier version of the island work.

## Run locally

The site uses static HTML, CSS, JavaScript and a bundled copy of Three.js. Serve [public/](public/) over HTTP so modules, map tiles and archived machines load correctly. For example, from the repository root with Python 3 installed, run

```sh
python -m http.server 4512 --bind 127.0.0.1 --directory public
```

Open [the local journey](http://127.0.0.1:4512/island-tour.html), [the command centre](http://127.0.0.1:4512/command-centre.html) or [the fabrication worksheet](http://127.0.0.1:4512/business.html#machine-cost). If the port is occupied, choose another port and change the local links accordingly. Keep the `.html` suffix for this server. Some higher-resolution imagery and terrain layers use external services.

Browser drafts and favourites belong to the site address and browser where you saved them. Export important work before changing sites or clearing storage. The machine cost worksheet only retains drafts while the page remains open.

### Check a change

The checks use Node.js, tested with Node 26. Run them from the repository root. To use the pinned Wrangler version, run `npm ci` once. You can then run `npm run preview` for a local Worker or use the Python server above.

```sh
node --test tests/*.test.cjs
node scripts/archive-machines.mjs --check
node scripts/page-history.mjs --check
```

See [deployment](#deploy) for recording a release. The [test suite](tests/) checks model behaviour, route data and links. Site visits, surveys and engineering reviews are separate work.

## Island journey and technical tools

### Two islands, one editor

[Mulgumpin](https://sandwormsystems.xyz/tunnel-studio?view=moreton) opens the same route editor and browser draft as Minjerribah. A fresh map includes the eight main lines and the Adder Rock link. Choose **Show full network** to see both islands. **Start new line** keeps new stops off the existing routes. Any crossing must be drawn explicitly. A shared link still opens a separate copy. Local preview, the public domain and the Workers address each have their own browser storage.

### Test the Dunwich proposal

1. Open [the construction study](https://sandwormsystems.xyz/tunnel-studio?start=straddie&service=stages) and choose **Pace**. The editable example assumes one metre per working hour per cutter. Clear the limit to reproduce the earlier supply-only comparison. Check parallel work against pausing to fit a ring. The last comparison duplicates the entire plant. The timetable covers first pour to last ring and assumes sufficient storage. It excludes launch, recovery, outages, stations and commissioning.
2. Choose **Follow the sand** and **Show final wash**. The first-pass percentage is a trial input. Follow untested material and separate local trials through the dry mass balance. Water and external starter stock are counted separately. The bunker check identifies the first batch needing diversion or a pause. The timeline continues to illustrate the storage that would be required.
3. Compare [a ferry crowd with bus capacity](https://sandwormsystems.xyz/mobility#traffic) or open [28 days on Straddie](https://sandwormsystems.xyz/mobility#season). Track people staying overnight, requests from Cleveland and bus queues at the two landings. Compare spare buses, added sailings, events and outages. Inspect each service and see [transport evidence and field checks](docs/island-transport-evidence.md) before interpreting results. The example uses hypothetical demand and starts with the proposed pods switched off.
4. [Call a car](https://sandwormsystems.xyz/mobility#peak) between any of 60 stops. The trip preview opens the lines it needs. Simulate a day to replay demand as you open the first eight Studio lines, compare cars and rail pods, and see where vehicles pull aside. [Size the boring fleet](https://sandwormsystems.xyz/mobility#borers) for the same lines and check how quickly the yard can supply them. The optional Adder Rock link stays separate.
5. [Choose a day in the year](https://sandwormsystems.xyz/mobility#year). Check [annual evidence and scope](docs/annual-travel-evidence.md) for the UQ visitor series, earlier spending example and the two-island ABC comparison. One-way requests replay the ferry manifests and local travel separately from the observed bus benchmark. Pod choices do not change the base timetable or put declined bookings back on buses.
6. Use [the Dunwich train test](https://sandwormsystems.xyz/mobility#mallon) to set train size, platforms, parking, charging and junction capacity. Only those physical settings apply to the optional Mallon connection. The two-hour crowd is a separate stress test. The [mixed hour](https://sandwormsystems.xyz/mobility#mixed-trial) dispatches passengers and cargo at a single landing.

The [public journey](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/island-tour) has 18 stops. **All stops** opens the index. Visitors can save individual views and copy links to a specific route, camera or activity. Edit [tour-scenes.js](public/tour-scenes.js) for the stop order, titles, options and related tools. The [command centre](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/command-centre#journey) is the technical index. [3D & animations](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/command-centre#scenes) groups interactive scenes by topic. [All pages](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/command-centre#pages) lists the underlying pages once each.

The command centre remembers visited scenes and the last scene in this browser. **Clear progress** affects only that list. A link such as `command-centre.html#scene/lining` opens a specific scene. Edit [journey-catalogue.js](public/journey-catalogue.js) when adding a technical scene and [page-directory.js](public/page-directory.js) when adding a page. Run `node --test tests/journey*.test.cjs tests/island-tour.test.cjs` to check both paths.

### How to read the sizes

The [Brisbane fleet study](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/brisbane-2032#fleet) and fabrication worksheet span **1–4.5 m cut diameters**. Service machines cover 1–1.5 m, local options 1.8–3.3 m and main machines 4–4.5 m. Lining and clearance reduce the usable space. The [network map](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/brisbane-2032#network) uses straight links between suburb reference points to explore scale. A crossing only makes a junction if the routes share a node.

The earlier Straddie and SMBI passenger scenarios retain a 5 m cut so their excavation, lining and material figures remain reproducible. The SMBI service study compares a 3.3 m cut with a proposed 3 m clear opening. Recalculate quantities for the chosen machine before carrying costs or production rates between studies.

### Workshop comparison

Open [Command centre](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/command-centre) to jump between the Gumpi proposal, the Straddie map, SMBI services and the Mallon workshop. Map previews use available local drafts and fall back to starting data. Opening a preview does not replace a draft. The workshop comparison uses the current trial length alongside the reference SMBI street mains, excluding individual branches and the passenger subway. The two trials start independently with one matching machine each. The example assumes two deliveries per size per year, 250 cutting days, up to two local drives and four SMBI drives. Output is a capacity scenario. Local fleet output uses one-drive and shared two-drive averages from the liner trial. The launch selection controls the separate loop animation. The model excludes machine transfers, site constraints, downtime, launch and retrieval.

## Funding and patient capital

Compare the first machine on Straddie, a repeat build and a repeat machine delivered overseas. First-build costs include engineering, tooling and prototype proving. Enter quantity and rate for each item, or explain any omitted or bundled work. Incomplete packages stay unpriced. Selling price, support, shared overhead and distributions have their own inputs.

The [Australian fabrication worksheet](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/business#machine-cost) keeps a separate in-tab draft for each cut and heavy fabrication location. Compare island fabrication with mainland fabrication followed by assembly on Straddie. Record a drawing revision, quantities and quote references before using any amounts. Keep site works outside the machine cost. The [supplier schedule](public/tbm-rfq.csv) is blank. Regenerate it with `node scripts/tbm-rfq.mjs` after package changes. Run `node --test tests/tbm-rfq.test.cjs tests/business-pricing.test.cjs` to check worksheet and schedule coverage.

In [the forecast](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/business#allocation), test a percentage of the projected Straddie allocation for the proposed Straddie Sovereign Wealth Fund. Enter the reserve and distribution shares explicitly. No supplier prices or allocation percentages are assumed. Only the portion left for direct works contributes to the estimate of tunnel metres. Forecast inputs reset on a fresh page load. Export the scenario CSV to keep a copy.

In [the tracker](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/business#tracker), record supporting evidence and update a request as it becomes committed and then paid. For partial payments, leave the balance open. Record patient capital received, principal returned and earnings paid separately. The tracker only totals recorded movements. It cannot initiate payments or check bank balances. Its records stay in this browser for this site. Export the register CSV before clearing browser data or changing devices.

## Music by i C. infinity

The [Gumpi music section](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/gumpi#ferry-songs) links to the two ferry songs from *Straddie Fun* and the artist’s own pages for [A Protopian Gambit](https://auraofintelligence.github.io/redlands-mayoral-campaign/music.html#top) and [Music Universe](https://auraofintelligence.github.io/i-C-infinity-music-universe/). The command centre keeps music in the footer so the ferry tools stay together.

Old bookmarks to `possibilities.html` lead to the Gumpi music section. Visitors with existing browser saves can download a copy of their data first.

## Machine garden and gravity battery

Open the [machine garden](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/mallon-yard?view=garden) to compare the launch prototype, tandem rams and telescopic rams. Select a machine to see its Brisbane timestamps and archived versions. The single-block hoist and the 24-block bank have their own views and separate working demonstrations. The current tandem model appears in the assembly shed and launch replay.

### Mallon campus comparison

Open [Campus journey](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/command-centre#scene/growth) to step through seven proposals from ferry access to island reinvestment. The figures use the current production order and the local funding register. The tour and office replay pause the production run. Office cameras show one representative per watch, with handovers at 06:00, 14:00 and 22:00 and a 15-minute lead in a simulated 365-day year.

Open [Island yards](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/tunnel-studio?service=yards) to compare a trial HQ near the Flinders loop with Mallon Street and [Industry Court](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/tunnel-studio?service=yards&yard=depot). Industry Court combines a North Link launch with a longer-term depot. A local concrete partnership is a separate possibility. The HQ serves Main Beach via the airport junction. The overlays follow the open route geometry without editing it. Compare the concrete plant lot with the [bus depot diversion](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/tunnel-studio?service=yards&yard=bus). Only an explicit draft action changes the line. See [depot parcel sources](public/depot-parcels.json).

The [clearing trace](public/flinders-footprint.json) spans Lots 67 SP104056 and 123 SP311721. The [Dunwich irrigation point](https://wetlandinfo.detsi.qld.gov.au/wetlands/assessment/monitoring/point-source-release/sewage-treatment-facilities/dunwich/) is inside it. Current irrigation, trusteeship and site suitability need to be resolved for both uses. The [3D wash plant](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/flinders-plant) keeps candidate court material separate. The [Sandy Sports Club plan](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/tunnel-studio?service=yards&phase=club) reuses the grounds and proposes a stop after construction. See [terrain sample provenance](public/yard-terrain.json).

At [Mallon North](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/mallon-yard?site=north&view=wash), the launch hopper buffers the conveyor. A proposed wet line feeds a wash plant, two working silos and the same transfer bridge shown in [camera 10](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/tbm-control?camera=10&belt=plant). The tipper replay and dispatch assumptions let you check the capacity required at a chosen production rate. They do not book deliveries. [Heavy mineral sands](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/spoil#minerals) covers sampling, local workshop uses and unresolved decisions. No assay, recovery yield or sale is assumed.

The [Mallon site plan](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/tunnel-studio?service=yards&yard=mallon) opens on **Centred North**. Switch to **Studio draft** to compare the current lines without editing them. The proposal uses Queensland’s mapped Lot 2 on D90450. Its recorded tenure is Reserve and its stated area is 45,560 m². See [map sources and limitations](public/gumpi-geography.md). Earlier North studies and the South site use rough Google Maps sketches. No title search or boundary survey has been made for this concept.

In the first-drive model the cutter starts descending 30 m ahead of the rear rail, at the polygon centre. The 55 × 12 m launch bed is about 37 m from its nearest mapped edge. Houses and tree roots need a site survey. The working yard has a Mallon Street truck circuit, a Mitchell Crescent staff entrance and a proposed footpath to the short Finnegan Street frontage. All access is hypothetical. **After works** follows the same 45° axis. Longer rows to the south-west give 336 marked bays before allowances for accessible parking, manoeuvring and tree retention.

Open [Route options](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/mallon-yard?site=north&view=site&options=1) to compare the current map, Centred North, North bend, North only, South only and Both stops. Each comparison shows the loop length, change from the current line, theoretical excavation volume and smallest sampled horizontal radius. **North bend** preserves the earlier approach through Mallon Street Park & Ride. **Both stops** runs through the earlier western North point and the South site.

Select a yard in the comparison to see the layout. Select its gold marker to return to the comparison. **Edit selected line in Studio** opens a separate copy. Drag stations or bends, then choose **Use as draft** to replace the saved loop. **Before works** shows the aerial image. With **Reposition**, select a building or the combined shed and launch, then tap the map or nudge one metre. **Align to loop** restores the mapped tangent. Layouts and production trials are kept locally by site and route option.

In [North chapters 3–5](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/mallon-yard?view=growth&chapter=3), scrub the six lifts into two stacks of three, the cutter and drive assembly, and the first dive. The parts shop keeps the inspection model and test bed. The operating TBM is assembled on the launch rails under a folding canopy. The assembled machine needs no cross-yard transfer. The dive is an illustrative vertical curve, independent of the final station depth and production clock.

Open **First tunnel** at [Mallon North](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/mallon-yard?view=entry) or [Mallon South](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/mallon-yard?site=south&view=entry). Select **Ride trolley** to follow two stacks of three lining segments from the factory gate into the shed. The [North ride](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/mallon-yard?view=loading&step=entry) takes one bend. The [South ride](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/mallon-yard?site=south&view=loading&step=entry) curves back into the bay on the smaller site.

**First drive** keeps the factory and launch connected. Choose **Free layout** to reposition them independently or compare opposing drives at North. South has one reversible launch bed. These are the maximum casting bank counts in the example layouts before any edits.

| Site and route | First drive | Free layout |
| --- | ---: | ---: |
| North, current line, South only or Both stops | 22 | 22 |
| North, North revision | 16 | 22 |
| North, North only | 14 | 22 |
| South, current line or either North option | 6 | 10 |
| South, South only or Both stops | 8 | 6 |

Run `node scripts/archive-machines.mjs` after edits or use `node scripts/archive-machines.mjs --watch` while building machines. Run `node scripts/archive-machines.mjs --check` before deployment. The archive keeps compressed Three.js scenes in public/machine-garden. It adds a revision for a changed reference pose. The first dates come from source file timestamps where available. The tandem model shares its source with the telescopic model, so its independent history starts at first capture. The archive records visible model changes. Code-only changes and earlier unrecorded versions are outside its scope.

The [gravity battery](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/gravity-battery) compares six vertical shafts, a radial tower and yard cranes with the same mass and rise. Solar generation serves local demand before the winches. The [overnight study](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/smbi-shafts) estimates half-hour loads for SMBI and three Straddie towns from historical counts and AER profiles. It links 14 Queensland bore logs to a variable-depth shaft cutaway and separates weight length, end clearances and effective travel. The default depth is an example. Bore logs cannot establish a suitable site or a safe shaft depth.

The yard model uses six overhead cranes, each transferring four blocks between two decks. The 480 t example splits the dry mass into 24 equal loads. A 20 m difference between decks gives 26.16 kWh of settled capacity. The motor uses energy for each lift, including clearance above a seat. The generator recovers energy on every loaded descent. With 90% motor efficiency and 85% generator efficiency the model draws 29.25 kWh net during charge and delivers 22.05 kWh net during discharge. Empty travel, horizontal work, standby power and structural sizing are excluded. The yard can pass its sand allocation and lift height to the simulation. Adjusting playback speed leaves the calculated power unchanged. Select a crane number to follow the spreader.

The [original single-block hoist](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/gravity-hoist) remains in the machine garden with its earlier settings, controls and archive. It models a 20 t, 20 m lift by default.

## Tunnel boring machine and lining sequence

Open the [TBM side cutaway](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/tbm-section) to follow the complete machine from assembly to surface recovery. The 9:42 replay (582 seconds) unfolds a shortened loop into a single side elevation with both ends at the same yard. Select a stage, scrub the replay, turn the view or focus on the shield and belt transfer. Remove the shield cover to see the mechanism and switch between nine cutterhead patterns.

[Inspect 3D](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/tbm-section?stage=lining&inspect=lining) pauses the replay at the same frame. Drag to orbit, Shift-drag to pan, scroll to zoom and double-click to centre on a part. Choose an assembly, hide layers or adjust the section plane. End-on removes obstructing equipment behind the selected bay. Copy view saves the current frame, cutter pattern, camera and section settings in a local link. The cyan pressure pickups are proposed positions. The dashed ground-freezing outline marks a study area only. The model does not simulate groundwater, freezing or pressure control.

The [lining sequence](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/tbm-section?stage=lining) shows two complete ring cycles in detail. Two electric vehicles take turns delivering one ring each, in two stacks of three curved segments. The EVs run on a concrete deck between the outer gantry rails. The yard and cutaway model 4° of negative camber on the rubber tyres as a visual assumption. An overhead trolley brings each segment to a staging saddle. A short-stroke rotary erector picks it up and swings it into place. The remaining drive is compressed. The centreline, cradle, equipment proportions and replay timing are illustrative and do not set production rates in the yard.

Open [the business model](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/business) to test a Dunwich proof drive, machine orders, erosion-control trials and the export contribution to later Straddie works. The starting map supplies the lengths. Prices, sites, schedule and approval assumptions are hypothetical. The five-year ledger can be printed or downloaded as CSV.

The [machine handover](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/tbm-control?camera=6&belt=transfer) and [side view of the tunnel conveyor](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/tbm-control?camera=8&belt=side) are in the first 75 seconds of the tour. [The Boring Company](https://x.com/boringcompany/status/2085893054678831187) describes more rollers for the upper loaded run than for the lower empty run. A return set on alternate hangers is an illustration. Camera 06 models one possible transfer between separate conveyors.

## Gumpi ferry terminal business case

Start with [the ferry terminal proposal](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/gumpi). The linked pages cover the offer, design, access, local production, costing and schedule of evidence checks. The ferry case uses site photographs. The homepage sprite sheet is navigation artwork.

The four field photographs are from the Gumpi Open Data Lab, captures 1, 13, 15 and 33 on 7 June 2026. Use full 2:1 originals only inside the 360° viewer in public/gumpi-360.js. Its opening angles and horizon settings are for viewing. Use the ordinary consultation board photograph for social previews. Do not use panorama crops, flat thumbnails, image links or CSS backgrounds. Test drag, pinch, zoom, reset, expanded mode and the software renderer after changing the viewer.

The $41 million figure is the published City Deal commitment. This project makes no fixed-price offer. Package inputs are deliberately blank until measured or assigned an explicit working basis. Saved JSON stays with the user. Keep personal or commercially restricted details out of public submissions.

Run `node --test tests/*.test.cjs` to check the panorama rules, costing and staffing. When editing the register, update gumpi-evidence.html and gumpi-register.csv together. See [deployment](#deploy) for the current Worker configuration.

## Gumpi station viewer

### Look around a station site

Choose [Amity Village](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/tunnel-studio?start=straddie&service=station3d&stop=amity), [One Mile](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/tunnel-studio?start=straddie&service=station3d&stop=one), [The Straddie Hotel](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/tunnel-studio?start=straddie&service=station3d&stop=hotel) or [Russell](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/smbi-subway?service=station3d). The passenger maps open with an aerial photo of the chosen stop. Old style links also start here. Open **Coastal**, **Hillside** or **Basement** below the map to compare three illustrative entrances without drawing a footprint. Use **Explore access in 3D** to study the lift, stairs and platform or **Site map** to return. The same examples are available at 60 Straddie and 14 SMBI passenger stops. Older designs still open from saved files.

Check paths, neighbouring roofs and the land between them. Turn on **Contours** to see changes in ground height. The One Mile option includes the toilet block. At the hotel, explore a lift and stairs from the basement car park and bottle shop level. This example omits the rest of the building.

Choose **Measure on the map**. Tap the ends of an edge, then tap to one side to set a perpendicular depth. The keyboard also works. Move the centre with the arrow keys and press Enter for each point. Measurements are approximate horizontal distances. The dashed outline is an optional covered entrance sketch, sized in whole metres from 10 × 10 m up to 14 × 12 m. Those limits belong to this model alone. The study uses an example 24 m platform and 12 m drop. Site levels, land use, permissions, access and cyclone resilience remain unverified.

The aerial, [lot and road lines](https://spatial-gis.information.qld.gov.au/arcgis/rest/services/PlanningCadastre/QSCF_LandParcelPropertyFramework/MapServer) and [contours](https://www.data.qld.gov.au/dataset/contours-1-metre-queensland-by-area-of-interest) use public grid requests. Only grid bounds go to Queensland services. Adding **imagery=local** to the query uses the offline overview and disables detailed measuring. See [map credits](public/qsat-credits.txt).

### Explore the ferry hall

Open the [Junner Street hall](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/gumpi-terminal) or go straight to [local makers](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/gumpi-terminal#gifts), the [café](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/gumpi-terminal#cafe) or [seafood counter](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/gumpi-terminal#catch). Each [AI concept](CONCEPT-IMAGES.md) opens at full resolution. The terminal proposal keeps services concealed within building components. The [SMBI utility study](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/smbi-services) shows pipes and maintenance access separately.

Use **Menu** to find pages, models and sections by name. Topic headings expand in place. Direct links also open the relevant section.

### Save your own station

Open **Edit & save** to describe your surface, well, stairs, lift and platform, or add any other space. These notes travel with the design and do not generate geometry. Edits last until the page reloads. Save **All parts** as JSON to reopen the model as a separate copy, or download Markdown for a readable brief. Only whole-station files carry the optional `model3d` settings.

Files use `sandworm.station.v1`. Each unit has an ID, name, parts, ideas, material notes and connections. Interfaces identify the handover between spaces. A single-unit file keeps the adjacent interface IDs. By default files omit coordinates, levels, line links and simulation results. The optional `mapSketch` carries unverified drawn markers, their individual height references and any measured map outline. Straddie groups nearby markers on different lines within 25 m for the picker. SMBI uses its passenger line junctions and a separate trial zero. The sketch leaves every siting and design choice open.

### Station viewer

Open [the station viewer](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/gumpi-stations) or serve `public/gumpi-stations.html` locally. The site parameter accepts one, junner, mallon or north. Start at `gumpi-stations.html?site=junner&design=government` for the government surface layout and proposed underground connection. Choose Plan to compare the drawing, then Station cutaway for the pods under the forecourt. Loop map opens the editable route at Junner Street. Passage follows the walk from the passenger hall to the platform. One Mile and both Mallon Street models accept `design=shelter`, `design=verandah` and `design=market`. The camera, passengers, trains and lift keep their positions when the building changes. Use Plan and Lift solar roofs to inspect the car spaces. Use Lift for the stair section.

The four -site.webp images come from the interactive models. The earlier One Mile entrance illustration is an AI concept informed by Luke’s Yabby Street aerial and street views. The aerials and the 13 December 2026 Google Maps measurements supplied by Luke inform the footprints. The land, vegetation, vehicle paths and station geometry in 3D are schematic. The site map keeps Luke’s outlines separate from the existing roads. The two parking footprints are alternatives. See evidence item 22 for the checks before pricing.

Check station-parking.js alongside station-capacity.js and the input defaults on the access page when changing a proposed layout. The south model counts 12 rows of 26 positions, the north model 12 rows of 42. Each row includes a clear strip beside an access bay. The shared platform and vehicle animation use station-rail.js and station-life.js. Three.js r160 is distributed under public/three-LICENSE.txt.

### Reusing a station and checking scale

Keep each site in metres with the lift and stair opening in the same place for every variation. The three surface options share the railway, passengers and clock. Give each additional design a permanent URL key in station-viewer.js, a matching button in gumpi-stations.html and a group in the corresponding surface builder's options array. Compare the new group from the same cameras. Keep the original design accessible for side-by-side review.

Junner Street uses the 2,048 × 1,448 Queensland concept sheet supplied by Luke. The at(u,v) transform in junner-site.js maps sheet pixels to local metres around (1161, 836), with +x up the sheet and +z to the right. The aerial shoreline match gives about 3.2 px/m. Two separate checks give 499/158.8 and 436/131.8 px/m. Replace that calibration with surveyed controls when available and recheck the shaft, kerbs and footprint against the updated sheet. The current drawing puts opposite corners of the hall and canopy at (1190,905) and (1246,760), or roughly 17.5 × 45.3 metres.

One Mile uses the north-up 1,920 px Yabby Street reference with the ferry pontoon at (342, 530). The model traces the point, tidal inlet, boat ramp and two club jetties at roughly 11.6 px/m. The shoreline, access and station pad stay fixed when the roof changes. Use `&view=plan`, `&view=ramp`, `&view=club`, `&view=terrace` and `&view=bank` to inspect the site. Replace the estimated 3 to 4 m cemetery bank, uninscribed markers and club details with surveyed data when available. The model does not locate individual burials.

The roughly 9 m rise towards Bayly Street illustrates Luke’s marked-up images. Use the aerial and street views for context. The URLs accept `&view=train`, `&view=section`, `&view=bayly`, `&view=cliff` and `&view=passage` at Junner Street. Older route bookmarks lead to the loop in Tunnel Studio.

All four sites accept `&view=bores`. A short platform tunnel sits alongside the running tunnel at each station. Both use the 4 m internal diameter in station-profile.js. Tunnel fit uses the same passenger pod lengths of 3 m, 4.5 m and 6 m and bend calculation as Tunnel Studio. The clearance check is static. The freight calculation is kept separately in scripts/freight-study.mjs.

Open `tunnel-studio.html?start=straddie&service=excavate` for the Dunwich construction trial from Mallon Street North. Try one machine in either direction or two sharing the yard. The yard supplies the tunnel lining and takes the excavated material back. The 3D assembly and dive at `mallon-yard.html?view=launch` illustrate the launch separately from the production clock. Placement, timing, recovery and imported materials are editable assumptions. The 12 ft yard comparison and 4 m passenger station use different clear diameters. Neither defines the finished design.

Keep the government version intact. junner-berths.js contains the three ramps, public jetty and new passenger pontoon. junner-hall.js describes the proposed pavilion within the hall footprint. The roof treatment, illustrative vessels, landscaping detail and train station are visual proposals. Check the Plan view against the [Queensland plan](https://www.yoursay-projects.tmr.qld.gov.au/download_file/view/7051/1554#page=3) and refresh the corresponding 3D still when a layout changes. Test navigation from the station gallery, return link and mobile camera controls. Run `node --test tests/*.test.cjs` before deployment.

## Tunnel Studio

The Gumpi ferry terminal upgrade is the starting case for the simulation. Keep One Mile for the Flyer, rebuild Junner Street for SeaLink and connect both to the proposed solar park-and-ride at Mallon Street. The [Dunwich loop trial](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/tunnel-studio?start=straddie&service=stages) runs the entire local circuit first. A completed drawing is only a connectivity check. Continue to the hypothetical island network only by explicitly assuming the trial succeeds. Votes, demand and other construction rules apply after the loop. Keep the editable full island map separate from the trial and avoid implying the loop has funding or approval.

Studio and command centre links resume the island draft automatically, starting from Straddie Subway V11 on a new browser. Earlier Studio drafts stay available separately. Use **View original V11 copy** or [open a fresh V11 copy](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/tunnel-studio?start=original) to see it again without replacing a saved draft. The copy stays separate until you choose **Use as draft**. **Find a station** centres a marker without extending the line. The 74 markers include shared stops on different lines. Select a station and choose **Link to another line** to create an independent connection with matching endpoints. The [Adder Rock link](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/tunnel-studio?start=straddie&view=adder-link) uses the hand-drawn route with two trial bends.

[Compare junctions](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/tunnel-studio?start=straddie&service=junctions) runs the current routes with the same parties for each design. A transfer waits for a free cart on the outgoing branch. A merge takes a shared slot and assumes a connector where levels differ. For up to ten busy junctions, the model prices all combinations and replays lower-cost candidates in order until the P95 target holds at every active junction for both days. Larger maps use a site-by-site choice and a combined retest. Queue timing can change decisions downstream. Use the 15-second comparison to test sensitivity. Costs are arbitrary index points and durability is a hypothetical equipment renewal interval.

V10 treats zero as trial mean sea level. One Mile and Junner Street share −25 m. Previously drawn offsets are provisional until edited. A positive displayed height uses a negative internal `depth` for compatibility with projection, travel and old files. `levelSet` distinguishes a deliberately chosen level. The profile draws the zero datum, without surveyed ground or seabed.

The starting map lives in `public/straddie-start.js`. Keep the hand-edited points and depths when updating labels. Camp access references in `public/beach-access.js` measure coverage independently of the station list.

Open [Tunnel Studio](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/tunnel-studio). The starting Dunwich loop measures about 3.38 km and uses six station markers and seven bends. Locations are approximate and depths are editable assumptions. Surface and tunnel coincide in this view. Drag a depth profile point vertically or use the 1–100 m slider. In Move mode, drag a station label or surface handle across the map. View 3D tilts the camera and shows the surface above the tunnel. Drag a lower dot to change depth when the two handles are separated. Saved drafts retain their view. Add ?view=top to open the satellite view from above or ?view=depth for the earlier tilted ×6 display.

At close zoom, Satellite streams Queensland Latest State Program aerial photography across the island. The finest requests sample about 10 cm per pixel. Actual detail and dates vary. This layer is licensed for non-commercial use. Requests reveal the geographic grid cells being viewed. Use ?imagery=local for offline viewing or sensitive areas. A link ending in ?view=top&at=153.4031819,-27.493342,7.8 centres One Mile at 7.8 screen pixels per metre without replacing the draft.

The offline base covers the whole editable island area with the native 2017 Queensland QSat mosaic. Studio loads visible PNG tiles from public/images/qsat and uses separate overviews at wider scales. The 10 × 21 grid covers 10,240 × 21,504 source pixels plus overlapping edges. Run scripts/fetch-qsat.ps1 in PowerShell 7 to fetch missing tiles. See public/qsat-credits.txt for attribution and licence.

The route follows the editable stations and bends, including both sides of Junner Street. Select any map point and press Delete, or use Delete station or Delete bend in the controls. Undo restores the point. Older drafts and links keep the positions and depths of their points. Studio ignores the former fixed station curves and recalculates length and excavation from the editable route. Open Gumpi loop selects the existing loop or adds a new reference line.

Open Tunnel Studio with ?view=loop to edit the current draft from above. Empty drafts stay empty until you draw or choose Open Gumpi loop. Old ?guide=junner links also open this view. Tap a point for Delete bend or Delete station directly on the map. Undo restores it. View 3D uses the same edited points and depths. The minimum radius is measured from the active line.

Select a station and choose Start a line here to copy its coordinates and depth into a separate line. Add stations on the map or select a town or existing station from the list. These are independent copies. Town markers are approximate. Names and coordinates are present in saved drafts, links and downloaded files.

### Mallon liner supply and loop timing

The Dunwich trial reads the last pilot liner settings applied or selected in Mallon’s 3D yard on this browser. Reload yard settings to pick up later changes. The loop uses the mapped length, Studio cut diameter and dry density, and the yard’s ring geometry and production equipment. The yard clock and existing stock stay separate. Adjustments in the trial stay in the tab.

Compare either single drive with two opposing drives from Mallon. The first view simulates both directions. Every installed ring advances its own face. Mixing, mould availability, curing, hoisting, checking, staging, delivery, installation and shared spoil removal determine completion times. The schedule assumes an unconstrained cutter unless an explicit cutting limit is entered. The initial 12 minutes per ring for installation is a scenario input. Curing continues outside shifts. The trial allows external mix supply and assumes staging space beyond the yard’s roller berths can be provided where indicated. It excludes the time and cost of setting up that extra storage. The separate Excavate target does not set the loop pace.

Compare immediate dispatch, the yard’s buffer, a chosen batch or the whole order. The clock includes pre-production, and the readout separates preparation from time at the face. The island comparison starts after the pilot and extrapolates the one-drive average for later lines. Those lengths have no detailed production schedule.

The Dunwich loop supports trips in either direction. The cutting sequence only describes excavation. In the trial, swap the origin and destination or compare the two paths to either landing. Studio’s Pods & electricity view takes the shorter path and assumes the pod returns empty along that same path for the energy estimate.

Station and Studio playback starts with four pods. By demand follows the selected passenger group. The energy comparison always uses the group and the chosen seats per pod.

Excavate follows the active line. The Dunwich clock follows installed rings from the yard including preparation. The optional rate worksheet and routes without the pilot use separate target assumptions. The playback speed is for viewing. At completion covers either the active line or the combined project, with one diameter and one set of trial inputs. The 3D centreline length uses true depths even when display depth is exaggerated. Projected energy covers excavation, pumping, movement and feed preparation. The optional Prufrock comparison assumes a nominal 4.27 m (14 ft) cut and a trial rate of 45.72 m/day (150 ft/day), the midpoint of the 100–200 ft/day description in [the Steve Davis interview](https://a16z.com/the-boring-company-the-future-underground/). [Prufrock’s one mile per week](https://www.boringcompany.com/prufrock) is a target. Use Prufrock trial changes only diameter and rate. For that rate comparison each machine takes an equal share of the distance. Calendar days equal total machine-days times seven divided by machine count and work days per week. The rate includes usual operational stops. Launches, relocation and station works are excluded. Loose volume uses the entered percentage increase over the in-place volume. Material examples fill empty fields only. Energy intensities require separate inputs. Dry solids use in-place dry density. Recovery and quartz content are independent percentages. Paving and thermal storage are possible feed allocations before manufacturing losses.

### Watching the tunnel take shape

Open [the command centre](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/tbm-control) for the automatic tour or [the camera wall](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/tbm-control?view=wall) for all 24 views. Choose Tunnel, Yard, Cutaway or Lining to filter the previews. Cameras 01–13 follow the tunnel lining, spoil conveyor and [Mallon Street North yard](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/mallon-yard) over 75 seconds on the replay clock. Cameras 02–05 play at 0.4× speed so the carrier and erector are easier to follow.

The tour adds 11 eight-second clips for a total of 163 replay seconds. Cameras 14–24 loop short chapters of the fixed six-segment cutaway trial. Start at [launch](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/tbm-control?camera=14) and watch the cutterhead, EV, hoist, staging saddle and rotating carriage. Follow [ring closure](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/tbm-control?camera=20), thrust shoe contact, hydraulic pressing and bolting through to [breakthrough and recovery](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/tbm-control?camera=23). Camera 05 uses a separate illustrative placement rig. The cutaway uses the overhead trolley and shorter pickup described above.

The scenes, cutter display and hydraulic readings are illustrative. Camera controls only affect the replay. On a standard browser gamepad, L1 and R1 change cameras, Cross pauses or plays, Circle switches views, Square zooms, Triangle resets the view and Options returns to the tour.

[The cutterhead library](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/cutterheads) pairs project references with illustrative models at a common display diameter. Drag or use the arrow keys to turn both faces together. Personal notes and compressed photos stay in this browser. The library also shows a road trailer, a three-stage surface recovery and an open-sided equipment train. Save the collection as JSON to back it up. Opening a file merges personal references and ignores duplicates. The built-in references come from the current catalogue.

[The reuse example](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/spoil#per-metre) measures the initial Straddie and Bay passenger plans together. The example separates recovered material, stock and actual use. The cost threshold is illustrative.

### Offshore study

[The depth map](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/spaceport) samples the 2022 NOAA ETOPO 15 arc-second grid. The marker reproduces an approximate distance and bearing from a sketch. The 40 km minimum is a study constraint. Both the outline and site are open questions. Volumes describe the water column inside each outline. The [separate Hyperloop sketch](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/spaceport#links) saves destination choices locally and can export them as JSON.

To refresh the embedded grid, run `node scripts/point-lookout-grid.cjs` with Node 22 or later, or supply a matching ERDDAP CSV as the first argument. Only the offshore views need the grid.

## Deploy

GoDaddy holds the registration for `sandwormsystems.xyz`. Cloudflare manages DNS and HTTPS. Keep both custom domains and `workers_dev: true` in [wrangler.jsonc](wrangler.jsonc) so existing links continue to work.

Use the `main` branch of [sandworm-island-infrastructure](https://github.com/auraofintelligence/sandworm-island-infrastructure). [wrangler.jsonc](wrangler.jsonc) points at the existing Cloudflare Worker `sandworm-subterranean-systems` and publishes only `public/`. Cloudflare Workers Builds watches this repository’s `main` branch. A push to `main` runs `npx wrangler deploy` from the repository root. Changes to the original GitHub Pages project stay on its own publishing path.

1. Run the [local checks](#check-a-change). After a model change, regenerate the machine archive as described [above](#machine-garden-and-gravity-battery).
2. Record public edits with `node scripts/page-history.mjs --message "Short release note"`. Keep [page-history.json](public/page-history.json) in the repository. Check it with `node scripts/page-history.mjs --check` and include the resulting history in the same commit as the site changes.
3. Run `npm ci` and `npx wrangler deploy --dry-run` before publishing. Push the reviewed commit to `main` and check the Cloudflare build for that commit. Wrangler runs `node scripts/page-history.mjs` before upload. For a manual recovery, verify the signed-in account and Worker before running `npm run deploy`.
4. Verify the [live journey](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/island-tour), the changed pages and the [register](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/page-register). The register stores review notes, acknowledgements and alert preferences in each browser.

### Cloudflare usage check

Run `node scripts/cloudflare-usage.mjs <wrangler-js-entry> <account-id>` from the project folder with the signed-in Wrangler installation. It reads the Cloudflare account via the official API and compares daily Worker requests, KV operations, D1 row activity, database count and storage against published Workers Free limits. The two UTC windows cover today and yesterday. Local file counts and sizes conservatively include ignored assets. The script also flags new bindings and local configuration that could invoke a Worker. Check the reported unavailable metrics before relying on the results. These are usage estimates, separate from subscription and invoice data.

## Sources

The tour uses an unchanged [1986 photograph of the old schoolhouse at Amity Point](https://www.redlandscoasttoday.com.au/local-history-amity-point-shoreline-erosion/) from Redland Libraries, Local History and Heritage Collection. The [original image](public/images/amity-erosion-1986.jpg) carries the source site's [CC BY-NC-SA 3.0 Australia terms](https://creativecommons.org/licenses/by-nc-sa/3.0/au/). Keep the date, source and credit with the picture. Check permissions before commercial reuse.

The [C-Hour introduction](https://auraofintelligence.github.io/C-Hour-introduction/) explains the proposal. The [Amity Point example](public/gumpi-industry.html#time) only illustrates the arithmetic. It records no contributions.

See the [source catalogue](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/sources), [imagery credits](public/qsat-credits.txt), [concept artwork notes](CONCEPT-IMAGES.md) and [overseas illustration notes](MARKETS-IMAGES.md). Public project commitments, scenario inputs and supplier quotes have different meanings. Keep their sources and dates with the figures.

## Licence

[Strange But True Public Source Licence](LICENCE.md) · [Read on the site](https://sandworm-subterranean-systems.auraofintelligence.workers.dev/licence) · [Download the Markdown](public/LICENCE.md). Original work copyright 2026 Luke Nathan Hayes / Strange But True / Aura of Intelligence. Third-party references retain their rights.

Engineering specifications remain open. Preserve the project’s geographic data and existing models when developing new views.
