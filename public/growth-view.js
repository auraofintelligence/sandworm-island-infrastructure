const slider=(id,label,min,max,step,value)=>`<label>${label} <output for="g-${id}"></output>
 <input type="range" id="g-${id}" min="${min}" max="${max}" step="${step}" value="${value}"></label>`
const link=(href,text)=>'<a href="'+href+'" target="_blank" rel="noopener noreferrer">'+text+' ↗</a>'
export const networkView=`
 <p class="eyebrow">Minjerribah · Eight proposed lines</p>
 <h2>Which line would you open next?</h2>
 <p>Open the North link and Flinders loop to reach Amity, or try the airport first. Each stage tests the same day of travel.</p>
 <div id="g-controls">
  <label>Build order <select id="g-order"><option value="north">North link first</option><option value="airport">Airport first</option><option value="lake">Bummiera first</option></select></label>
  ${slider('stage','Lines open',0,8,1,1)}
  <button id="g-play">Play stages</button>
  <button id="g-next">Open next line →</button>
 </div>
 <div id="g-lines" role="group" aria-label="Toggle individual lines"></div>
 <div class="grow-grid">
  <div class="grow-box g-map">
   <canvas id="g-map" role="img" aria-label="Proposed island lines and stops"></canvas>
   <p>Solid lines are open. Dashes show future lines. Tap near a stop to change your destination.</p>
   <div class="g-two"><label>From<select id="g-from"></select></label><label>To<select id="g-to"></select></label></div>
   <p id="g-trip"></p><p id="g-calls"></p>
  </div>
  <div class="grow-box">
   <div class="g-date"><strong id="g-date"></strong><a href="#year">Change day ↓</a></div>
   <h3 id="g-summary"></h3>
   <div class="g-bar" id="g-bar"></div>
   <p id="g-delta" role="status"></p>
   <div class="g-two" id="g-crowds">
    <div><b id="g-ridden"></b><canvas aria-hidden="true"></canvas>By pod</div>
    <div><b id="g-other"></b><canvas aria-hidden="true"></canvas>Need another way</div>
   </div>
   <p id="g-legend"></p>
   <div id="g-train"></div>
   <p id="g-size"></p>
   <div class="g-two">
    ${slider('sets','Trains each way per line',0,24,1,6)}
    ${slider('carriages','Pods per train',1,4,1,2)}
   </div>
  </div>
 </div>
 <div class="grow-box">
  <h3>How many trips does each new line make possible?</h3>
  <div id="g-steps"></div>
  <p id="g-steps-note"></p>
  <p id="g-pool"></p>
  <div class="g-two">
   ${slider('share','Foot passengers choosing pods (%)',0,100,5,60)}
   ${slider('local','Local outings by pod (%)',0,100,1,18)}
  </div>
  <h3>Where does the service fill up?</h3>
  <p id="g-pressure"></p>
  <div id="g-table"></div>
  <p id="g-tight"></p>
  <div class="g-two"><label>Give one line extra trains<select id="g-target"></select></label>
   ${slider('boost','Extra trains each way',0,18,1,0)}</div>
  <p id="g-impact" role="status"></p>
  <div class="g-three">
   ${slider('wait','Max wait per train (min)',0,60,1,15)}
   ${slider('battery','Usable battery per pod (kWh)',5,40,1,24)}
   ${slider('power','Charging per line (kW)',0,2400,60,720)}
  </div>
  <p id="g-annual" role="status"></p>
  <button id="g-reset">Reset network</button>
 </div>
 <details class="reading-detail"><summary>How routes, seats and time limits work</summary>
  <p>These are build choices for the first eight lines in <a href="tunnel-studio.html?start=original">Tunnel Studio</a>. The optional Adder Rock link is outside this comparison. Stops on different lines within 25 metres are treated as one interchange. The map traces the design. The order is a suggestion.</p>
  <p>Every stage replays the same day's ferry loads and local outings. People travelling with cars stay with their cars. Each foot passenger leg can request a pod. Local outings use people who have a free day here, after allowing for bus outings and events. Each adds two independent requests. Destinations, work trips and travel preferences are assumptions. The study keeps bus and ferry loads fixed. It does not put unsuccessful requests onto another service or count pod trips as extra visitors.</p>
  <p>Passengers can leave a landing after five minutes. For the trip back they set off 90 minutes before the boat and must arrive five minutes early. Local trips have a noon or 9.30 pm deadline. The shortest route includes a three-minute penalty per change. Bookings reserve seats on every section in request order. A trip only counts if every connection fits. A different route might work.</p>
  <p>Each line gets an independent track in each direction. Trains leave their starting station from 4.30 am. Trips must finish by 9.30 pm. Allow 36 km/h between stops, 15 seconds for speed changes and 40 seconds at each stop. Each six-metre pod seats eight. Stations need room for the entire train.</p>
  <p>Allow 0.35 kWh per pod per kilometre, 90% charging efficiency and up to 30 kW per plug. The supply splits evenly between directions. Trains recharge for at least three minutes after a lap or at the end of a line. The longest lines need larger batteries. Station power, gradients, engineering clearances, real loads and safe separation still need testing. <a href="#mallon">Try the separate Dunwich engineering test →</a></p>
 </details>
`
export const yearView=`
 <p class="eyebrow">July 2025 – June 2026 · Illustrative year</p>
 <h2>When is the island busiest?</h2>
 <p>Choose a month and a day. Visitors can stay for several nights. Residents leave for work and come home. Every crossing needs a place on a boat.</p>
 <div class="grow-box">
  <div class="g-date"><strong id="g-range"></strong><a href="#peak">See these trips on the lines ↑</a></div>
  <div id="g-months" aria-label="Average daily population high by month"></div>
  <div class="g-two"><label>Travel date<input id="g-datepick" type="date" min="2025-07-01" max="2026-06-30" value="2025-12-27"></label>
   <label>Day of the year<input id="g-day" type="range" min="1" max="365" value="180"></label></div>
  <div class="g-three"><button id="g-high">Peak day</button><button id="g-low">Quiet day</button><button id="g-work">Most commuters</button></div>
  <p id="g-headline"></p><div class="g-four" id="g-balance"></div><p id="g-buses"></p>
  <div class="g-two"><label>Visitor estimate<select id="g-base"><option value="uq">UQ · 2019 midpoint</option><option value="past">2018 spending study</option><option value="abc">ABC · both islands</option><option value="own">My own estimate</option></select></label>
  <label>Services on this day<select id="g-incident"><option value="">Ordinary schedule</option><option value="relief">Extra boats and buses</option><option value="fault">Breakdown from 1 pm</option><option value="event">Point Lookout event</option></select></label></div>
  <div class="g-two">${slider('split','Assumed Straddie share (%)',0,100,1,75)}${slider('visits','Straddie visits',0,700000,5000,420000)}</div>
  <p id="g-source"></p>
  <div class="g-three">${slider('peak','Peak weighting',1,4,0.1,1.8)}${slider('commutes','Local ferry round trips',0,450000,1000,288000)}${slider('residentShare','Starting on Straddie (%)',0,100,5,50)}</div>
  <div class="g-two">${slider('busLocal','Residents and guests on a bus outing (%)',0,25,1,9)}${slider('busFoot','Foot visitors taking a bus (%)',0,100,1,26)}</div>
  <p id="g-pending" role="status"></p>
 </div>
 <div class="grow-box">
  <h3>How many stays does that mean?</h3>
  <div class="g-four" id="g-ledger"></div>
  <p id="g-money"></p>
  <p id="g-check"></p>
  <p><strong>Historical spending example.</strong> The 2018 study modelled A$174.1 million, including A$43.25 million for travel to and from the island. We keep those prices fixed. Each day trip allows $70 plus $50 for travel. An overnight visit allows $132 per night plus $148 for the return trip. The estimate includes all requested visits, even if boats fill up. Local earnings and today's prices remain unknown.</p>
 </div>
 <details class="reading-detail"><summary>Economic Transition Strategy, data and assumptions</summary>
  <p>${link('https://qyac.net.au/wp-content/uploads/2023/08/nsi-economic-transition-strategy.pdf#page=37','Economic Transition Strategy, project 5')} led to visitor research. ${link('https://www.publications.qld.gov.au/ckan-publications-attachments-prod/resources/6b307bcd-e698-4c24-ada6-06cc473e588c/minjerribah-uq-visitor-research-report-round-3.pdf?ETag=17d9556498318d1a740ab063a4631c22#page=24','UQ Round 3')} estimated 390,000–450,000 visits in 2019. At the midpoint, 260,000 visitors use passenger ferries and about 160,000 travel by vehicle ferry. Subtracting 520,000 visitor crossings from 1,096,000 passenger ferry legs leaves about 576,000 resident and commuter crossings.</p>
  <p>${link('https://www.publications.qld.gov.au/ckan-publications-attachments-prod/resources/6b307bcd-e698-4c24-ada6-06cc473e588c/minjerribah-uq-visitor-research-report-round-3.pdf?ETag=17d9556498318d1a740ab063a4631c22#page=40','Figure 7')} supplies monthly patterns for day visits, stays and commuters from July 2020 to June 2021. The pandemic affected those travel patterns. We borrow them for cars too. The survey found 38.3% day visitors. Other visits averaged 3.4 nights. The earlier ${link('https://media.caapp.com.au/pdf/db35hw/c6084469-63b1-44d6-8275-25416885bf2e/34.%20Vol%202%20Appendix%20R.pdf#page=29','2018 comparison, Table 3')} uses one-third day trips and 3.7 nights. Both use the 2019 travel split here.</p>
  <p>${link('https://www.abc.net.au/news/2026-12-07/no-tourism-boom-after-north-stradbroke-island-sand-mine-shuts/107448492','ABC News')} reported 568,000 visitors across Minjerribah and Mulgumpin combined. Their individual shares are unknown. Only the assumed Straddie share enters this model.</p>
  <p>We spread demand within months around weekends, school breaks, Easter and 26 December to 1 January. Peak weighting redistributes a fixed number of visits. Commuting demand halves on weekends and public holidays. Four weeks of June-like travel seed the opening population. Assume 2,200 residents, three people per visiting car, and an adjustable split of resident and mainland commuters. Missed morning commutes expire at noon. Others still need a return ferry.</p>
  <p>We replay the <a href="#season">published schedules used for the four-week study</a> on these dates. Christmas excludes unconfirmed Flyer and bus capacity. The event adds 700 visiting spectators, draws up to 350 people already here and sets aside two spare buses. Extra services add two round trips per ferry service and up to three extra buses on busy 880 runs. A fault removes Sea Breeze and two buses for five hours. The incident follows the selected date.</p>
  <p>${link('https://www.data.qld.gov.au/dataset/qconnect-urban-bus-patronage/resource/90ecfca0-179e-428d-a97c-ef300ec03d67','Queensland bus patronage')} provides a check on the two named routes. Separate sweeper and adjustment entries are excluded. A trial of 9% local outings and 26% of foot visitors taking a bus comes close to the two-route total. We need surveys to check both assumptions. We still need passenger counts by sailing, transfer surveys, vehicle bookings and current spending evidence. <a href="https://github.com/auraofintelligence/sandworm-island-infrastructure/blob/main/docs/annual-travel-evidence.md" target="_blank" rel="noopener noreferrer">Research notes ↗</a></p>
 </details>
`
