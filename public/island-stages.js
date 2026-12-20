import {steps,findings,exitReview} from './loop-panels.js?v=peak3';
import {makeEstimate,showRates} from './loop-review.js?v=peak3';
import {yardVariant} from './mallon-route.js?v=lot2';
import {batches,launchOrder,cutLoop,readPilot,supply,yardInputs,yardHref} from './loop-supply.js?v=peak3';
import {machine} from './tunnel-concept.js';
import {roadLinks} from './stage-roads.js';
import {junctionGraph,shortest} from './junction-model.js?v=12';
import {segments,streets} from './smbi-coverage.js';
import {fleetTrial,workshopOutput,dunwichLine,loopCheck,cuttingDay,uses,rank,exampleTrips,tally,refined,programme,progress,reachable,openGraph,ledger} from './stage-model.js?v=6';
const $=id=>document.getElementById(id);
const num=n=>Math.round(n).toLocaleString('en-AU');
const put=(id,value)=>$(id).textContent=value;
const km=n=>(n/1000).toFixed(2)+' km';
const pops=[2200,30000];
const palette=['#87ebce','#83bbff','#fdc983','#c7adff','#ff9f80','#e3e886'];
function dialog(id,label,html){
 const el=document.createElement('dialog');
 el.id=id;el.setAttribute('aria-labelledby',label);el.innerHTML=html;
 document.body.append(el);return el
}
function choices(id,items,selected){
 $(id).replaceChildren(...items.map(([key,label])=>new Option(label,String(key))));
 if(selected!=null)$(id).value=String(selected)
}
export function attachStages(routes,current,junctions,southYard=false,alignment=()=>null){
 const box=dialog('stages','stTitle',`
 <div class="stTop"><div><small id="stKicker">Community simulation</small><h2 id="stTitle">Island connections</h2></div>
 <a id="stBid" href="site-map.html#build" target="_top">Site map</a><button id="stVote" class="go">Vote on priorities</button><button id="stClose" aria-label="Close island connections">×</button></div>
 <p id="stEmpty" hidden>Add two named stations on a connected line to start a trial.</p>
 <div id="stContent">
 <div id="stIntro" hidden>${steps}</div>
 <div class="stBar">
 <select aria-label="Build order" id="stPolicy"><option value="demand">Most trips per km</option><option value="short">Shortest section</option><option value="lines" disabled>Lines first · awaiting votes</option><option value="stations" disabled>Stations first · awaiting votes</option></select>
 <select aria-label="Scenario population" id="stPop"><option value="0">2,200 people</option><option value="1" selected>30,000 peak</option></select>
 <div id="stTimes"><button>08:00</button><button>12:00</button><button>17:00</button></div>
 </div>
 <div class="stGrid">
 <div class="stMap"><div class="stKey"><span id="stBuilt">Open</span><span>Cutting</span><span>Future</span></div>
 <canvas id="stCanvas" role="img" aria-label="North-up section plan"></canvas>
 <div class="stRouteBox"><div id="stRoute"></div><small id="stStreetCredit" hidden>Violet · surface roads<br>© OpenStreetMap contributors</small></div></div>
 <div class="stData">
 <div id="stPlant" hidden>
 <div id="stRouteStudy"><small>Lining simulation · proposal</small><div class="stAcross"><h3>Mallon Street ${southYard?'South':'North'}</h3><b id="stOrderSize"></b></div>
 <p id="stSource"></p>
 <div class="stLaunch" id="stLaunch">
 <button value="forward"></button><button value="reverse"></button><button value="both"></button>
 </div>
 <p id="stDirection"></p>
 <label id="stBoreLabel">Cut diameter<select id="stBore"><option value="fleet">4.5 m · fleet study</option><option value="map">Original map comparison</option></select></label>
 <p id="stResult"></p><p id="stWarning"></p></div>
 <p id="stLimit" role="status"></p>
 <button id="stStorageHold" hidden></button>
 <div id="stPace">
 <h3>What changes with a second borer?</h3>
 <p id="stContext"></p>
 <div id="stRace"></div>
 <p id="stCompareTime"></p>
 <p>From first pour to last ring. Try 1 metre an hour as an example, then clear the cutting limit to see what the yard alone can supply. Replace it with measured rates after trials.</p>
 <div class="stInputs">
 <label>Metres cut per hour per machine<input type="number" id="stCutRate" step="any" min="0.001" max="1000000" placeholder="No cutting limit"></label>
 <label>When to fit a ring<select id="stOverlap"><option value="during">During cutting</option><option value="after">Pause cutting to fit</option></select></label>
 </div>
 <div class="stInputs"><button id="stSupplyOnly">Clear cutting limit</button><button id="stCutTrial">Test 1 m per hour</button></div>
 <div class="stInputs"><button id="stRockRate">Try 80.47 m per day</button><a href="mobility.html#borers" target="_top">Compare larger fleets →</a></div>
 <p>The Nashville hard-rock scenario averages 3 miles in 30 days across two machines. This sets each cutter to 3.3528 metres per working hour. It assumes 24-hour operation. Island sand needs its own trial.</p>
 <p id="stCutNote"></p><p id="stFlow"></p>
 <div class="stInputs">
 <label>Wash plant (wet tonnes per hour)<input type="number" id="stWash" step="any" value="120" min="0.001" max="1000000" required></label>
 <label>Wet sand conveyor (tonnes per hour)<input type="number" id="stBelt" step="any" min="0.001" max="1000000" required></label>
 <label>Minutes to fit one ring per machine<input id="stInstall" type="number" min="0.01" step="any" value="12" required></label>
 </div>
 <h3>What if we doubled conveyor capacity?</h3><p id="stExperiment"></p>
 <h3>How many rings can each step handle?</h3>
 <p>Four lowest rates, in rings per shift. The shortest bar shows the tightest limit under continuous operation.</p>
 <div id="stBars"></div>
 <div class="stInputs">
 <label>Stock before launch<select id="stBatch"><option value="1">First ready ring</option><option value="yard">Yard buffer</option><option value="custom">Custom batch</option><option value="all">Entire loop</option></select></label>
 <label id="stStockLabel" hidden>Rings before launch<input type="number" min="1" step="1" value="100" id="stReserve" required></label>
 </div>
 <div class="stMetrics" id="stMetrics"></div>
 <p id="stStaging"></p>
 <details id="stCalculation">
 <summary>Show the working &amp; adjust the yard</summary>
 <p id="stMath"></p>
 <div class="stInputs" id="stPlantInputs"></div>
 <p id="stCapacityNote"></p>
 <table><thead><tr><th>Shared supply &amp; drives</th><th>Rings / shift</th><th>m / shift</th></tr></thead><tbody id="stLimits"></tbody></table>
 <p id="stTiming"></p>
 <p>The return belt shares its capacity across both drives. Staging beyond the roller berths needs extra space and handling. The separate plant comparison splits the initial stock between yards, with at least one ring per yard. The map, quantities and costs use the selected route and one shared yard.</p>
 <div class="stAcross"><button id="stReload">Reload yard settings</button><a id="stYardLink" target="_blank" rel="noopener">Open Mallon 3D yard ↗</a></div><p>The 3D yard runs its own clock. Check wash capacity here before comparing the yard animation.</p>
 </details>
 </div><details id="stPilotOrder"><summary>Section timing</summary><div id="stStops"></div></details>
 </div>
 <div id="stFerries" hidden>
 <div class="stAcross"><h3>Mallon Street ↔ ferry landings</h3><b id="stPilotLength"></b></div>
 <p>Pods can travel both ways. Choose a ferry to see the shorter trip, then try the return journey.</p>
 <div class="stTwo" id="stLandings"></div>
 <p id="stCircuit" aria-live="polite"></p>
 <a id="stPeak" href="mobility.html#traffic" target="_top">Test peak crowds at both ferries →</a>
 <div class="stTwo"><button id="stSwap">⇄ Swap direction</button><button id="stOther"></button></div>

 </div>
 <div id="stBallot"><div class="stAcross"><h3>Which connections matter to you?</h3><b id="stCount"></b></div>
 <p id="stLeaders"></p>
 <label id="stTuning" hidden><input type="checkbox" id="stTune" checked>Try the suggested station locations</label>
 <p id="stShift"></p>
 <details id="stOrder"><summary>Explore the timeline by line or station</summary><div id="stScores"></div></details></div>
 <div id="stJourneys"><div class="stAcross"><h3>Everyday journeys</h3><b id="stJourneyTotal"></b></div>
 <label class="stRoadSwitch"><input id="stRoads" role="switch" type="checkbox">Include surface roads in the shuttle trial</label>
 <p id="stMode"></p>
 <p>Pick a starting point to explore where people might head next. Each build order uses the same example journeys.</p>
 <div class="stRanks"><div><b>Where trips start</b><div id="stFrom"></div></div>
 <div><b>Destinations from here</b><div id="stTo"></div></div></div>
 <select aria-label="Explore departures from a station" id="stOrigin"></select>
 <p id="stPair"></p></div>
 <div id="stClock"><div class="stAcross"><h3><span id="stNetwork">Network progress</span> · Day <span id="stDay"></span></h3><b id="stLength"></b></div>
 <div class="stSlider"><button id="stPlay">Play</button><button id="stStart" aria-label="Back to day zero" title="Back to day zero">↺</button><input type="range" id="stProgress" aria-label="Elapsed day" min="0" step="1">
 <button id="stNext">Next section</button><button id="stEnd">Finish</button></div>
 <div id="stTrack"><i></i></div><div class="stAcross"><b id="stServed"></b><span id="stMiss"></span></div>
 <p id="stModes"></p>
 <p id="stFronts"></p><p id="stFace"></p><p id="stInventory"></p>
 <p id="stDelta"></p>
 <div id="stReview" hidden>
 <h3>Last ring installed in the model</h3>
 <p id="stReviewText"></p>
 <p>The next step would be to test real ferry arrivals, accessible boarding, reliability and costs with the island community. Completing the drawing alone cannot establish success or funding.</p>
 <button id="stExpand" class="go">Explore a hypothetical island expansion</button>
 </div>
 <button id="stReturn" hidden>Back to the Dunwich trial</button>
 <button id="stSandJump" class="text">Explore uses for the sand ↓</button>
 <label id="stYardLabel">Start &amp; spoil yard<select id="stYard"></select></label>
 <button id="stCompare">Compare junctions at this stage →</button>
 <p id="stException"></p></div>
 ${findings}
 <details id="stShop"><summary>Straddie &amp; SMBI · TBM production by size</summary>
 <p>Two projects start together. The first size follows this map. The second is for SMBI street mains, with property branches and passenger lines excluded.</p>
 <label class="stAcross">Years of production <input type="number" id="stYears" value="5" min="1" max="100" required></label>
 <div class="stSize"><b>Cut Ø (m)</b><b>Built / year</b><b>Built in total</b></div>
 <div id="stSizes"></div>
 <div class="stAcross"><button id="stAddSize">+ Size</button><b id="stOutput" role="status"></b></div>
 <div class="stTwo">
 <label>Working shifts per year<input type="number" id="stWorkYear" value="250" min="1" max="366" required></label>
 <label>SMBI example m / drive / shift<input type="number" id="stMainsPace" value="${machine.mid}" min="0.01" step="any" required></label>
 <label>Local drive limit<input type="number" id="stLocalLimit" value="1" min="1" max="2" required></label>
 <label>SMBI drive limit<input type="number" id="stMainsLimit" value="4" min="1" max="32" required></label>
 </div>
 <p id="stDrives"></p>
 <p><a href="mobility.html#borers" target="_top">Plan independent work fronts and compare up to 32 machines →</a></p>
 <div id="stProjects" aria-live="polite"></div>
 <div id="stYearsTable"></div>
 <p>Each project starts with one TBM in hand. New machines arrive evenly through each year. Each extra drive starts as soon as a machine arrives, up to the limit. The annual comparison uses average output per shift. SMBI assumes independent supply. Setup, moves and station works take extra time.</p>
 <p><a href="smbi-builder.html">Explore the four islands’ utility mains →</a></p>
 <p>Example output at a steady rate. These figures stay in this tab. Production is separate from deployment. The loop animation uses the selected launch above.</p>
 </details>
 <div id="stMaterial"><div class="stAcross"><h3>Sand from tunnelling</h3><b id="stCut"></b></div>
 <div id="stSandTime">
 <p id="stWholeCut"></p>
 <div class="stTwo" id="stSort">
 <label>Pass the first test (%)<input id="stPass" type="number" min="0" max="100" step="any" required></label>
 <label>Pass a different test (% of held stock)<input id="stRetest" type="number" min="0" max="100" step="any" value="0" required></label>
 </div>
 <p>Try 100% in either box. Fine grains could suit another mix. Mineral-rich grains need a lab analysis. Keep any second pass separate for local trials.</p>
 <div class="stAcross"><label for="stSandClock">Day <b id="stSandDay"></b></label><button id="stLastWash">Show final wash</button></div>
 <input type="range" id="stSandClock" min="0" step="1">
 <div id="stDryTotals" class="stAcross"><h3>Dry tonnes</h3><b id="stDryCheck"></b></div>
 <p id="stBatchAudit"></p>
 <div id="stSolidsBar" aria-hidden="true"></div><div id="stSolidsRows"></div>
 <p id="stLinerSand"></p>
 <div id="stStorage"><h3>Will it fit at Mallon?</h3><p id="stOverflow"></p><p id="stSpace"></p><strong id="stSpaceGap"></strong>
 <p>This check assumes assigned loads leave as soon as the yard can release them.</p></div>
 </div>
 <p id="stBalance"></p>
 <label>Yard release limit (m³ / day)<input id="stCapacity" type="number" min="0" max="1000000" value="250" step="1"></label>
 <div class="stAcross"><h3>Ideas for using the sand</h3><b id="stAvailable"></b></div>
 <p>Try different shares for the ideas you like. Any sand left over stays at the yard.</p>
 <div id="stUses"></div>
 <div class="stAcross"><button id="stSplit">Split evenly</button><button id="stStock">Keep in stock</button></div>
 <p id="stRecipe" role="status"></p>
 <a id="stAmity" hidden href="spoil.html#amity" target="_blank" rel="noopener">Test a delivery to Amity Point ↗</a>
 <p>Trial volumes only. Erosion works and reefs need site and material assessment. Both storage ideas need energy to charge.</p></div>
 <details id="stNotes"><summary>How the trial works</summary>
 <p id="stPilotMethod" hidden>The Dunwich trial follows the six stations on the starting map. A solid route shows completed sections. A dashed route shows the planned connection. Distances follow the tunnel centreline. The clock starts with the first pour and counts elapsed days through installation. Two drives alternate deliveries and meet along the loop. Launch works, retrieval, fit-out, testing and approvals are excluded. The ferry proposal and its funding are separate from this simulation.</p>
 <div id="stIslandMethod"><p>In the example, 10% of the population moves in groups of up to eight. On a peak day 70% of groups are drawn from the ferry stops, versus 20% on an ordinary day. Others start in neighbourhoods. Morning favours town stops (65%), midday favours the coast (70%) and evening returns home. These are invented preferences. Each hour measures intended trips independently, even if the previous trip required a different form of transport.</p>
 <p>Each vote ranks up to three lines and three stations for 3, 2 and 1 points. Ties use map order. Lines first takes the shortest approach and completes each ranked line. Stations first connects the ranked stops by the shortest available approach. Then the other list is applied, followed by demand. Stops along the way can open earlier. Station shifts use the most popular offset per first-choice stop. A tie keeps the original position. All connected markers move together in a temporary copy.</p>
 <p>Every trip follows the shortest available tunnel route. Two markers on different lines within 25 m count as a junction. Connected means a path exists. Queues and fleet size are separate questions. Compare junctions uses all sampled hours at the chosen stage and tests both population sizes.</p>
 <p>For the island scenario, the full Dunwich trial comes first. From the chosen yard, one machine takes a section touching the built network. The demand rule ranks sections by all-day passengers on the finished plan divided by section length. Shortest section takes the shortest first. Both are experiments. Neither guarantees the best sequence. New sections open at the end of the cut. The clock excludes relocations, fit-out, maintenance and approvals.</p>
 </div><p>All shuttles are assumed to run on clean electricity. Combustion vehicles cannot enter tunnels. The same assumptions apply to a custom build or any supplier. See the <a href="https://auraofintelligence.github.io/moreton-bay-autonomous-mobility/">Moreton Bay mobility proposal</a>.</p>
 <p>Surface mode keeps every complete underground trip. For the remainder it tries mapped streets to the nearest open stops and uses a direct road route if shorter. Road access is assumed within 120 m of selected streets. Road vertices and ends within 2 m can join. Street legs use 30 km/h. Beach tracks are excluded. These partial maps omit streets and restrictions. Access, portal feasibility, directions and permissions are unverified. Only tunnel legs enter the junction trial.</p>
 <p>Street data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> via Protomaps · ODbL 1.0. <a href="gumpi-geography.md">Map notes</a></p>
 <p id="stDig"></p>
 <p>All spoil goes to the chosen trial yard. Amounts use equivalent in-place volume, before bulking. The yard releases up to its daily limit and holds the rest. Allocations are feedstock ideas only. Heat storage requires an external heat source. Walls, building products and reef modules need material testing and independent review. No marine placement is assumed. This trial excludes haul capacity, land availability and environmental clearance.</p>
 </details>
 <nav id="stWalk" aria-label="Continue the trial"><button id="stPrev"></button><button class="go" id="stContinue"></button></nav>
 </div></div></div>`);
 const poll=dialog('stPoll','stQuestion',`
 <div class="stAcross"><h2 id="stQuestion">Vote on priorities</h2><button id="stCancel" aria-label="Close build survey">×</button></div>
 <p>Which lines or stations would make a difference to you? Pick one or rank up to three of each, starting with your favourite. Your vote shapes this simulation only.</p>
 <form id="stForm">
 <div id="stRanks"></div>
 <fieldset id="stRefine" disabled><legend>Optional location change for your first choice</legend>
 <p id="stFocus">Pick a station to test a shift along both axes.</p>
 <div class="stTwo"><label>East (m)<input id="stEast" type="number" min="-250" max="250" value="0" required></label>
 <label>North (m)<input id="stNorth" type="number" min="-250" max="250" value="0" required></label></div>
 <p>Use negative values for west or south. Zero keeps the mapped position. This trial leaves your drawing unchanged.</p></fieldset>
 <label>Which shuttle routes would you like to try?<select id="stVoteRoad"><option value="">No preference</option><option value="tunnel">Underground only</option><option value="both">Tunnels and surface roads</option></select></label>
 <p>Both options use clean electricity. The simulation starts with the most popular choice, or underground only in a tie. You can try either setting.</p>
 <p id="stError" role="alert"></p>
 <div class="stAcross"><button class="go">Vote &amp; see the effect</button><button type="button" id="stUndo">Undo last vote</button></div>
 <p>Votes stay in this tab. Reloading or changing the route resets the tally.</p>
 </form>`);
 let graph,base,roads,baseRoads,dig,plan,state,trips,results,wave=0,timer,signature,preview,selected,priorities,baseline,comparison;
 let pilot,training=false,expanded=false,landing,trialYard;
 let inbound=false,longWay=false;
 $('stSwap').onclick=()=>{inbound=!inbound;paintLoop()};
 $('stOther').onclick=()=>{longWay=!longWay;paintLoop()};
 let mode='forward',inputs,localRun,inventory,loop,single,pair,modified=false,savedPilot=false;
 const decimal=n=>n.toLocaleString('en-AU',{maximumFractionDigits:2});
 let step=new URLSearchParams(location.search).has('workshop')?'price':'route',mapDiameter;
 const estimate=makeEstimate();
 const labels={route:'Route',pace:'Find the bottleneck',proof:'Test the assumptions',price:'Price the work',sand:'Sand uses'};
 const orderSteps=['route','pace','proof','price'];
 function chooseDiameter(){
   dig.diameter=pilot&&$('stBore').value==='fleet'?Math.min(mapDiameter,4.5):mapDiameter;
   if($('stSizes').children.length)$('stSizes').firstElementChild.firstElementChild.value=dig.diameter;
   put('stDig',(pilot?(training?'The lining trial uses its own cut diameter. The saved map is unchanged. ':'Loop timing comes from Mallon. Later island sections extrapolate the one-drive average. '):'')+dig.diameter+' m cut · '+dig.yield+'% first pass assumption. Hold the rest for testing.')
 }
 function review(){
   if(!training||!localRun)return;
   const method=$('stMethod'),exit=exitReview(method.selectedIndex,localRun,loop,yard().name);
   put('stExit',exit.place);put('stProof',exit.proof);
   estimate(localRun,method.value,plan.steps.length,yard().name+' · '+mode)
 }
 $('stMethod').onchange=review;
 function selectStep(next,move=true){
   if(move)stop();
   if(next!=='island')step=next;
   box.dataset.step=next;
   const blocked=box.classList.contains('stBlocked');
   for(const button of $('stSteps').children){
     button.setAttribute('aria-pressed',button.value===step);
     button.disabled=blocked&&button.value!=='pace'
   }
   $('stWalk').hidden=!training||blocked;
   $('stSandJump').textContent=training?'Follow the sand →':'Explore uses for the sand ↓';
   const i=step==='sand'?0:orderSteps.indexOf(step);
   $('stPrev').hidden=i===0&&step!=='sand';
   $('stPrev').onclick=()=>selectStep(orderSteps[i-1]||'route');
   $('stPrev').textContent='← '+(labels[orderSteps[i-1]]||'Route');
   const target=orderSteps[i+1]||'route';
   $('stContinue').textContent=(target==='route'?'Back to the route':labels[target])+' →';
   $('stContinue').onclick=()=>selectStep(target);
   if(move){
    box.scrollTop=0;
    ($('stSteps').querySelector('[aria-pressed=true]')||$('stPrev')).focus({preventScroll:true})
   }
 }
 for(const button of $('stSteps').children)button.onclick=()=>selectStep(button.value);
 const fields=[
   ['bays','Curing banks',1,22,1],['width','Max ring width (m)',.2,2],
   ['batchRate','Mixer (m³/h)',0,1e6],['cureHours','Cure time (h)',.01,1e4],
   ['pick','Hoist min / piece',.01,1440],['finishMin','Check min / ring',.01,1440],
   ['water','Water (% dry mass)',0,1000],
   ['inSpeed','Feed belt (m/s)',0,100],['hours','Shift (h)',.01,24],
   ['workDays','Shifts / week',.1,7],['cureArea','Mould area / bank (m²)',0,1e7]
 ];
 const plantFields=fields.map(([key,label,min,max,step='any'])=>{
   const el=document.createElement('input'),wrap=document.createElement('label');
   Object.assign(el,{id:'stPlant_'+key,type:'number',required:true,min,max,step});
   wrap.append(label,el);$('stPlantInputs').append(wrap);
   return [key,el]
 });
 function loadYard(){
   let saved;
   try{saved=readPilot(localStorage,southYard,yardVariant(current().lines.find(line=>line.name==='Dunwich')||{points:[]}))}catch{}
   savedPilot=!!saved;modified=false;
   inputs=yardInputs(plan.trialLength,dig,saved);
   for(const [key,el] of plantFields)el.value=inputs[key]??'';
   $('stInstall').value=inputs.lineRate>0?+(60*inputs.width/inputs.lineRate).toFixed(3):12;
   $('stCutRate').value=inputs.cutRate??(training?1:'');
   $('stOverlap').value='during';
   $('stWash').value=inputs.washRate??120;
   $('stReserve').value=inputs.reserve;
   $('stBelt').value=inputs.wetRate;
   $('stBoreLabel').hidden=mapDiameter<=4.5;
   $('stBore').options[1].textContent=mapDiameter+' m · original map, outside fleet';
 }
 $('stReload').onclick=()=>{loadYard();rebuild(true)};
 for(const [id,value] of [['stSupplyOnly',''],['stCutTrial',1],['stRockRate',3.3528]])$(id).onclick=()=>{
   $('stCutRate').value=value;modified=true;rebuild(true)
 };
 $('stPlant').onchange=e=>{
   if(e.target.matches('input,select'))modified=true;
   if(e.target.id==='stBore')chooseDiameter();
   if(e.target.matches('select,input'))rebuild(true)
 };
 for(const b of $('stLaunch').children)b.onclick=()=>{mode=b.value;rebuild(true)};
 function calculate(){
   if(!inputs)loadYard();
   const d={...inputs,metres:plan.trialLength,diameter:dig.diameter,yield:dig.yield,density:dig.density??inputs.density};
   for(const [key,el] of plantFields)d[key]=el.valueAsNumber;
   if(modified&&d.bays!==inputs.bays)d.paths=null;
   d.washRate=$('stWash').valueAsNumber;
   d.wetRate=$('stBelt').valueAsNumber;
   d.cutRate=$('stCutRate').value===''?null:$('stCutRate').valueAsNumber;
   d.pauseToFit=$('stOverlap').value==='after';
   // The loaded rate has already set stInstall. Keeping both silently
   // throttles a later edit to the old value.
   delete d.lineRate;
   const opt=$('stBatch').value;
   $('stStockLabel').hidden=opt!=='custom';
   const source=modified?'Trial adjustments':savedPilot?'Saved Mallon pilot':'Mallon example';
   put('stSource',source+' · '+decimal(d.metres)+' m loop · '+d.diameter+' m cut. Each ring lines one short section of the tunnel.');
   const count=Math.ceil(d.metres/d.width);
   $('stReserve').max=count;
   const reserve=opt==='all'?count:opt==='custom'?+$('stReserve').value:opt==='yard'?d.reserve:1;
   const install=+$('stInstall').value;
   const order=$('stPilotOrder');
   try{
     if(!$('stCutRate').checkValidity()||!$('stWash').checkValidity()||!$('stBelt').checkValidity()||plantFields.some(([,el])=>!el.checkValidity())||!$('stInstall').checkValidity()||opt==='custom'&&!$('stReserve').checkValidity())
       throw Error('Check the highlighted settings. The starter batch must fit the ring order.');
     const run=n=>supply(d,n,install,reserve);
     single=run(1);pair=southYard?single:run(2);
     localRun=mode==='both'?pair:single;
     inventory=batches(localRun);
     if(training)loop=cutLoop(plan,localRun,mode==='reverse');
   }catch(e){
     loop=localRun=single=pair=null;
     box.classList.add('stBlocked');
     $('stCalculation').open=true;
     put('stLimit','On hold · '+e.message);
     for(const id of ['stOrderSize','stMetrics','stStaging','stMath','stLimits','stTiming','stCapacityNote','stProjects','stYearsTable','stDrives'])put(id,'');
     for(const b of $('stLaunch').children)b.textContent=b.value==='both'?'Two drives':'One drive';
     return false
   }
   box.classList.remove('stBlocked');
   const {p,days,limits,average,first,end,waiting,extra,start}=localRun;
   const dir=mode==='both'?2:1;
   plan.pilotDays=baseline.pilotDays=days;
   dig.advance=single.average;
   if(!training)return true;
   const label=s=>s.name.replace(' Park & Ride','');
   for(const b of $('stLaunch').children){
     const both=b.value==='both';
     b.setAttribute('aria-pressed',b.value===mode);
     const title=document.createElement('b');
     b.hidden=both&&southYard;
     title.textContent=both?'Two machines':'Via '+label(b.value==='reverse'?plan.steps.at(-1).from:plan.steps[0].to);
     b.replaceChildren(title,both?'Timing test only':'One machine')
   }
   put('stOrderSize',num(p.rings)+' rings · '+num(p.rings*p.pieces)+' pieces');
   $('stPeak').href='mobility.html?loop='+Math.round(d.metres)+'&bore='+Math.min(4.5,d.diameter)+'#traffic';
   const sorted=limits.slice().sort((a,b)=>a[1]-b[1]);
   put('stDirection',mode==='both'?'Two tunnel boring machines (TBMs) would need separate launches and a way out before meeting. This tests timing before any recovery work.':'One tunnel boring machine (TBM) starts at Mallon and returns to the yard. Reversing it changes which stop comes first. The model assumes uniform ground.');
   put('stResult',decimal(end/1440)+' days from first pour to last ring. '+(d.cutRate?'Assumed cutting speed · '+d.cutRate+' metres per hour per machine.':'No cutting limit set. This tests supply alone.')+' See Pace to compare.');
   put('stWarning','Recovery unresolved. Launch, breakdowns, retrieval, stations and commissioning are outside this clock.');
   $('stYardLink').href=yardHref(southYard,launchOrder(localRun),mode,alignment()||'original');
   put('stContext',d.bays+' casting banks · '+d.hours+' hours per shift · '+d.workDays+' shifts a week · '+num(p.rings)+' rings.');
   showRates(localRun,single,southYard?null:pair,install);
   review();
   $('stLabPlan').href='materials.html?cureHours='+d.cureHours+'#lab';
   put('stLabMix',decimal(p.volume*p.rings)+' cubic metres of lining mix for this loop. The trial assumes '+d.cureHours+' hours in the mould before lifting.');
   const delay=supply({...d,cureHours:d.cureHours*2},dir,install,reserve);
   put('stCureTest','If curing took '+decimal(2*d.cureHours)+' hours, the same order would take '+decimal(delay.end/1440)+' days. Replace this sensitivity test with a measured release time under Pace.');
   const duration=t=>t<1440?decimal(t/60)+' h':decimal(t/1440)+' days';
   $('stMetrics').replaceChildren(...[['Before first install',first],['First install to finish',end-first],['Total elapsed',end]].map(([title,t])=>{
     const cell=document.createElement('div'),b=document.createElement('b');
     b.textContent=duration(t);cell.append(title,b);return cell
   }));
   const plain=start>1?supply(d,dir,install,1):localRun;
   const delta=t=>Math.abs(t)<.3?'unchanged':duration(Math.abs(t))+(t>0?' longer':' shorter');
   const faceTime=end-first;
   put('stStaging',num(start)+' ring'+(start===1?'':'s')+' ready before dispatch. '+(extra?num(extra)+' extra storage positions needed. ':'')+
     (start===1?'Try casting ahead to compare time at the face.':'Compared with immediate dispatch, time at the face is '+delta(faceTime-(plain.end-plain.first))+'. Total time is '+delta(end-plain.end)+'.'));
   put('stMath',d.bays+' casting banks · '+d.hours+' hours per shift · '+d.workDays+' shifts per week. '+decimal(d.metres)+' m ÷ '+d.width+' m max, rounded up to '+num(p.rings)+' rings × '+p.pieces+' pieces. Each ring uses '+decimal(p.volume)+' m³ of mix and produces '+decimal(p.wet*p.width)+' wet tonnes. Cut area = π × diameter² ÷ 4. Multiply by the actual ring width, '+d.density+' dry tonnes per cubic metre and a water factor of '+(1+d.water/100)+'. Total to remove · '+decimal(p.wet*d.metres)+' wet tonnes.');
   put('stCapacityNote',num(p.beds*d.bays)+' mould sets × '+p.day+' shift minutes ÷ ('+decimal(p.pour)+' pour + '+decimal(p.cure)+' cure + '+decimal(p.load)+' lift minutes). Conveyor = '+d.wetRate+' tonnes per hour × '+d.hours+' hours ÷ '+decimal(p.wet*p.width)+' tonnes per ring. Installation = '+dir+' × '+p.day+' ÷ '+install+' min/ring.');
   $('stLimits').replaceChildren(...sorted.map(([k,v])=>{
     const row=document.createElement('tr');
     for(const text of [k,decimal(v),decimal(v*p.width)])row.insertCell().textContent=text;
     return row
   }));
   put('stTiming','These limits assume continuous shifts. Playback follows each ring through curing, staging, delivery and installation. Curing continues off shift. Combined waiting for liners after the first deliveries is '+duration(waiting)+'. Changes here stay in this trial.');
   put('stDrives','Fleet estimates use the Mallon trial average per working shift. One drive averages '+decimal(single.workRate)+' m.'+(southYard?' South models one machine.':' Two together average '+decimal(pair.workRate)+' m with shared supply.'));
   order.querySelector('summary').textContent='Section timing · '+plan.steps.length+' sections';
   $('stStops').replaceChildren(...loop.directed.map(s=>{
     const b=document.createElement('button');
     b.textContent='Day '+s.day+' · '+label(s.from)+(s.meet?' ↔ ':' → ')+label(s.to)+' · '+num(s.block.length)+' m'+(s.meet?' · faces meet':'');
     b.onclick=()=>{stop();seek(s.day)};
     return b
   }));
   return true
 }
 const due=metres=>cuttingDay(plan,metres,dig.advance);
 const votes=[],shares=uses.map(()=>0);
 let mainsLength,loadingMains=false;
 async function loadMains(){
   if(mainsLength||loadingMains)return;
   loadingMains=true;
   try{
     const response=await fetch('smbi-roads.json');
     if(!response.ok)throw Error();
     mainsLength=segments(streets(await response.json())).reduce((m,s)=>m+s.length,0)
   }catch{mainsLength=0}
   loadingMains=false;
   showOutput()
 }
 $('stShop').ontoggle=()=>{if($('stShop').open)loadMains()};
 function showOutput(){
   const rows=Array.from($('stSizes').children);
   const input=rows.map(row=>({diameter:row.children[0].valueAsNumber,rate:row.children[1].valueAsNumber}));
   const years=+$('stYears').value,days=+$('stWorkYear').value;
   const totals=$('stSizes').querySelector('input:invalid')?null:workshopOutput(input,years);
   rows.forEach((row,i)=>{row.children[2].textContent=totals?num(totals.bySize[i]):'—'});
   put('stOutput',totals?num(totals.annual)+' per year · '+num(totals.total)+' total':'Use distinct sizes and whole counts.');
   const results=$('stProjects'),table=$('stYearsTable');
   results.replaceChildren();table.replaceChildren();
   if(!totals||!plan||pilot&&!single)return;
   if(!mainsLength){results.textContent=loadingMains?'Loading SMBI street mains…':'Reopen to retry loading SMBI streets.';return}
   const trials=[
     [training?'Dunwich ferry loop':pilot?'Straddie network':'Current map',plan.length,pilot?single.workRate:dig.advance,+$('stLocalLimit').value],
     ['SMBI utility mains',mainsLength,+$('stMainsPace').value,+$('stMainsLimit').value]
   ];
   const runs=trials.map(([,length,pace,limit],i)=>fleetTrial(length,input[i].diameter,pace,input[i].rate,limit,days,years,i===0&&pilot?pair.workRate:Infinity));
   if(runs.some(r=>!r)){results.textContent='Check cutting days, advance and drive limits.';return}
   runs.forEach(({cut,finish,gross,peak},i)=>{
     const [name,length,pace]=trials[i],card=document.createElement('div'),title=document.createElement('b'),bar=document.createElement('progress');
     title.textContent=name+' · '+input[i].diameter+' m cut';
     bar.max=length;bar.value=cut;bar.setAttribute('aria-label',name);
     card.append(title,bar,km(cut)+' of '+km(length)+' · '+num(gross)+' m³ excavated · '+decimal(pace)+' m/shift for one drive · '+peak+' peak drive'+(peak===1?'':'s')+' · '+(finish?'finished on shift '+num(finish):'year '+years));
     results.append(card)
   });
   const grid=document.createElement('table');
   const row=items=>{const tr=grid.insertRow();for(const item of items)tr.insertCell().textContent=item};
   row(['Year',training?'Dunwich':'Local','SMBI mains']);
   for(let i=0;i<years;i++)row([i+1,...runs.map(r=>km(r.timeline[i]))]);
   table.append(grid)
 }
 function addSize(diameter,primary=false){
   const row=document.createElement('div');
   row.className='stSize';
   row.innerHTML='<input type="number" aria-label="Cut diameter in metres" required min="0.0001" step="0.0001"><input type="number" aria-label="Machines built per year" min="0" required value="2"><b></b>';
   const size=row.firstElementChild;
   size.readOnly=primary;
   size.value=diameter;
   if(!primary&&$('stSizes').children.length>=2){
     const remove=document.createElement('button');
     remove.textContent='×';remove.setAttribute('aria-label','Remove size');
     remove.onclick=()=>{row.remove();showOutput()};
     row.append(remove)
   }
   $('stSizes').append(row);
   return size
 }
 $('stAddSize').onclick=()=>{addSize('').focus();showOutput()};
 $('stShop').oninput=showOutput;
 const population=()=>pops[+$('stPop').value];
 const yard=()=>graph.stops[+$('stYard').value];
 const day=()=>+$('stProgress').value;
 function stop(){clearInterval(timer);timer=null;put('stPlay','Play')}
 function unlock(){
   priorities=tally(votes);
   const n=votes.length,opts=$('stPolicy').options;
   for(const [i,key] of [[2,'lines'],[3,'stations']]){
     const locked=!priorities[key].length;
     opts[i].disabled=locked;
     opts[i].textContent=locked?(i===2?'Lines':'Stations')+' first · awaiting votes':'Voted '+key+' first'
   }
   if(opts[$('stPolicy').selectedIndex]?.disabled)$('stPolicy').value='demand';
   const both=votes.filter(v=>v.mode==='both').length,only=votes.filter(v=>v.mode==='tunnel').length;
   $('stRoads').checked=both>only;
   put('stCount',n+' vote'+(n===1?'':'s'));
   $('stUndo').disabled=!n;
   $('stUndo').textContent=n?'Undo last vote ('+n+')':'Undo last vote';
   $('stTuning').hidden=!priorities.shifts.size;
   const top=[priorities.lines.length&&base.lines[priorities.lines[0][0]].name,
     priorities.stations.length&&base.stops[priorities.stations[0][0]].name].filter(Boolean);
   put('stLeaders',top.length?'Leading choices · '+top.join(' and ')+'. Try another order to compare.':
     'Think of a journey you make often. Try putting a line or station first and see how the network changes.')
 }
 function setupRanks(){
   $('stRanks').replaceChildren();
   const lines=base.lines.map((l,i)=>[i,l.name]).filter(([i])=>base.lines[i]!==pilot&&base.blocks.some(b=>b.line===base.lines[i]));
   const stations=base.stops.filter(s=>s.edges.length&&!s.edges.some(e=>e.block.line===pilot)).map(s=>[s.id,s.name]).sort((a,b)=>a[1].localeCompare(b[1]));
   for(let i=0;i<3;i++)for(const [key,list] of [['Line',lines],['Station',stations]]){
     const label=document.createElement('label'),select=document.createElement('select');
     select.id='st'+key+i;
     label.append(key+' '+(i+1),select);$('stRanks').append(label);
     choices(select.id,[['',i?'Optional':'Choose '+(key==='Line'?'a line':'a station')],...list]);
     select.onchange=syncRanks
   }
   syncRanks()
 }
 function syncRanks(){
   put('stError','');
   for(const key of ['Line','Station']){
     const taken=new Set();
     for(let i=0;i<3;i++){
       const select=$('st'+key+i);
       select.disabled=taken.size<i;
       if(select.disabled||taken.has(select.value))select.value='';
       for(const opt of select.options)opt.disabled=taken.has(opt.value);
       if(select.value!=='')taken.add(select.value)
     }
   }
   const first=$('stStation0').value;
   $('stRefine').disabled=first==='';
   put('stFocus',first===''?'Choose a first station to test an adjustment.':base.stops[+first].name)
 }
 function show(){
   const key=JSON.stringify([current().lines,current().dig]),changed=signature!==key;
   if(changed){
     $('stBore').value='fleet';
     inputs=null;votes.length=0;wave=0;signature=key;selected=null;expanded=false;landing=null;trialYard=null;inbound=longWay=false;
     $('stPolicy').value='demand'
   }
   if(!box.open)box.showModal();
   box.scrollTop=0;
   loadStage(changed)
 }
 function loadStage(reset){
   const all=routes();
   pilot=dunwichLine(all);training=!!pilot&&!expanded;
   base=graph=junctionGraph(training?[pilot]:all);
   const incomplete=training&&!loopCheck(graph,new Set(graph.blocks));
   const empty=!graph.blocks.length||incomplete;
   $('stEmpty').hidden=!empty;$('stContent').hidden=empty;
   put('stEmpty',incomplete?'The Dunwich trial needs a closed loop. Check the station markers and Close loop in the editor.':'Add two named stations on a connected line to start a trial.');
   put('stKicker',training?'Gumpi ferry terminal upgrade · proposal':'Community simulation');
   put('stTitle',training?'Dunwich loop trial':'Island connections');
   $('stClose').setAttribute('aria-label','Close simulation');
   for(const id of ['stIntro','stPlant','stFerries','stPilotMethod','stInventory','stFronts'])$(id).hidden=!training;
   for(const id of ['stBallot','stJourneys','stPolicy','stPop','stTimes','stIslandMethod','stCompare','stException','stTrack','stDelta'])$(id).hidden=training;
   $('stVote').hidden=training||empty;
   $('stBid').hidden=false;
   $('stServed').parentElement.hidden=training;
   $('stYardLabel').hidden=!!pilot;
   $('stReturn').hidden=!expanded;
   $('stReview').hidden=true;
   $('stDrives').hidden=!training;
   put('stBuilt',training?'Cut':'Open');
   put('stNetwork',training?'Excavation':'Network progress');
   put('stEnd',training?'Finish loop':'Finish');
   box.classList.toggle('pilot',training);
   if(empty)return;
   const stations=graph.stops.filter(s=>s.edges.length&&(!pilot||s.edges.some(e=>e.block.line===pilot)));

   const home=(southYard&&stations.find(s=>s.name==='Mallon Street South'))||stations.find(s=>s.name.startsWith('Mallon Street'))||stations[0];
   const yards=stations.map(s=>[s.id,s.name]).sort((a,b)=>a[1].localeCompare(b[1]));
   choices('stYard',yards,pilot?home.id:reset?home.id:trialYard??home.id);
   if(training){
     const ferries=stations.filter(s=>s!==home&&['Junner Street','One Mile'].includes(s.name));
     const targets=ferries.length?ferries:stations.filter(s=>s!==home);
     landing=targets.find(s=>s.name===landing?.name)||null;
     $('stLandings').replaceChildren(...targets.map(s=>{
       const button=document.createElement('button');
       button.value=s.id;button.onclick=()=>{landing=s;longWay=false;paint()};
       return button
     }))
   }
   const data=current().dig;
   mapDiameter=data.diameter??machine.diameter;
   dig={...data,diameter:mapDiameter,advance:data.advance??machine.mid};
   $('stPass').value=dig.yield;
   chooseDiameter();
   if(!$('stSizes').children.length){
     addSize(dig.diameter,true);
     addSize(dig.diameter===3.3?'':3.3)
   }else $('stSizes').firstElementChild.firstElementChild.value=dig.diameter;
   if(!training||$('stShop').open)loadMains();
   unlock();rebuild(reset)
 }
 $('stExpand').onclick=()=>{
   if(!training||state.next||!loopCheck(graph,state.opened))return;
   stop();expanded=true;selected=null;loadStage(true);box.scrollTop=0
 };
 $('stReturn').onclick=()=>{stop();expanded=false;selected=null;loadStage(true);seek($('stProgress').max);box.scrollTop=0};
 $('showStages').onclick=show;
 $('stClose').onclick=()=>box.close();box.onclose=stop;
 $('stVote').onclick=()=>{stop();$('stForm').reset();setupRanks();poll.showModal()};
 $('stCancel').onclick=()=>poll.close();
 $('stForm').onsubmit=e=>{
   e.preventDefault();
   const ids=key=>[0,1,2].map(i=>$('st'+key+i).value).filter(x=>x!=='').map(Number);
   const lines=ids('Line'),stations=ids('Station');
   if(!lines.length&&!stations.length&&!$('stVoteRoad').value){put('stError','Choose a line, station or shuttle mode.');return}
   const vote={lines,stations,mode:$('stVoteRoad').value,east:+$('stEast').value,north:+$('stNorth').value};
   if(!refined(window.THREE,base,current().lines,tally([...votes,vote]).shifts)){
     put('stError','That shift would change junctions or leave the map. Try a smaller adjustment.');return
   }
   votes.push(vote);unlock();
   if(lines.length||stations.length)$('stPolicy').value=lines.length?'lines':'stations';$('stTune').checked=true;
   poll.close();rebuild();box.scrollTop=0
 };
 $('stUndo').onclick=()=>{votes.pop();unlock();rebuild()};
 $('stRoads').onchange=()=>{stop();update()};
 for(const id of ['stTune','stPop','stYard','stPolicy'])$(id).onchange=()=>{selected=null;rebuild()};
 Array.from($('stTimes').children).forEach((b,i)=>b.onclick=()=>{
   wave=i;selected=null;paint()
 });
 $('stOrigin').onchange=()=>{selected=+$('stOrigin').value;paint()};
 $('stProgress').oninput=()=>{stop();update()};
 $('stCapacity').oninput=()=>{if($('stCapacity').value&&$('stCapacity').checkValidity())materials()};
 $('stCapacity').onchange=()=>{if(!$('stCapacity').value||!$('stCapacity').checkValidity())$('stCapacity').value=250;materials()};
 function seek(d){$('stProgress').value=d;update();if(day()>=+$('stProgress').max)stop()}
 $('stStart').onclick=()=>{stop();seek($('stProgress').min)};
 $('stNext').onclick=()=>{stop();seek(training?state.next.day:due(state.next.end))};
 $('stEnd').onclick=()=>{stop();seek($('stProgress').max)};
 $('stPlay').onclick=()=>{
   if(timer)return stop();
   if(!state.next)seek($('stProgress').min);
   put('stPlay','Pause');
   // Stop on each opening, even when a short section fits inside one tick.
   timer=setInterval(()=>{
     const end=training?state.next.day:due(state.next.end);
     const stride=Math.max(1,Math.ceil(Math.min(state.next.block.length/dig.advance/4,+$('stProgress').max/180)));
     seek(Math.min(end,day()+stride))
   },145)
 };
 function rebuild(reset=false){
   stop();
   const policy=training?'demand':$('stPolicy').value;
   trialYard=yard().id;
   graph=!training&&$('stTune').checked?refined(window.THREE,base,current().lines,priorities.shifts):base;
   const fixed=training?[]:exampleTrips(base,population());
   trips=graph===base?fixed:exampleTrips(graph,population());
   plan=programme(graph,trips,yard(),policy,priorities);
   baseline=programme(base,fixed,base.stops[yard().id],'demand');
   comparison={fixed};
   baseRoads=training?null:roadLinks(base,window.GumpiGeography);
   roads=graph===base?baseRoads:roadLinks(graph,window.GumpiGeography);
   const offsets=[...priorities.shifts].map(([id,[e,n]])=>base.stops[id].name+' '+Math.abs(e)+' m '+(e<0?'W':'E')+' / '+Math.abs(n)+' m '+(n<0?'S':'N'));
   put('stShift',offsets.length?offsets.join(' · ')+(graph===base?' · off':' · '+(plan.length-baseline.length).toFixed(1)+' m difference across the plan'):'');
   const blocked=!!pilot&&!calculate();
   if(!pilot)box.classList.remove('stBlocked');
   selectStep(training?(blocked?'pace':step):'island',false);
   for(const id of ['stClock','stMaterial','stPilotOrder','stShop'])$(id).hidden=blocked;
   $('stFerries').hidden=!training||blocked;
   if(blocked){
     state={opened:new Set()};preview=null;draw();return
   }
   if(training)put('stPilotLength',km(plan.length));
   else schedule();
   if(!training||$('stShop').open)showOutput();
   const slider=$('stProgress');
   slider.min=expanded?due(plan.trialLength):0;
   slider.max=due(plan.length);
   $('stStart').title=expanded?'Replay from the completed loop':'Back to day zero';
   $('stStart').setAttribute('aria-label',$('stStart').title);
   if(reset)slider.value=slider.min;
   update()
 }
 function schedule(){
   const list=$('stScores');list.replaceChildren();
   const byStop=new Map(),byLine=new Map();
   const add=(table,key,d)=>table.set(key,[Math.min(table.get(key)?.[0]??d,d),Math.max(table.get(key)?.[1]??d,d)]);
   for(const s of plan.steps){
     const d=pilot&&s.end<=plan.trialLength?loop.directed.find(t=>Math.abs(t.end-s.end)<.001)?.day??plan.pilotDays:due(s.end);
     add(byLine,graph.lines.indexOf(s.block.line),d);
     add(byStop,s.from.id,d);add(byStop,s.to.id,d)
   }
   for(const [key,timetable] of [['lines',byLine],['stations',byStop]]){
     const scores=new Map(priorities[key]);
     const heading=document.createElement('b');
     heading.textContent=key==='lines'?'Lines · first to last section (day)':'Stations · first connection (day)';list.append(heading);
     const items=key==='lines'?graph.lines:graph.stops;
     const ids=items.map((_,i)=>i).sort((a,b)=>(timetable.get(a)?.[0]??Infinity)-(timetable.get(b)?.[0]??Infinity));
     for(const i of ids){
       const row=document.createElement('button'),right=document.createElement('span');
       const days=timetable.get(i);
       right.textContent=days?num(days[0])+(key==='lines'&&days[1]!==days[0]?' – '+num(days[1]):''):'Isolated';
       row.disabled=!days;
       row.append(items[i].name+(scores.has(i)?' · '+scores.get(i)+' pts':''),right);
       row.onclick=()=>{stop();seek(days[0]);$('stOrder').open=false};
       list.append(row)
     }
   }
   const line=priorities.lines[0]?.[0],station=priorities.stations[0]?.[0];
   const dayOf=(table,id)=>table.has(id)?'day '+num(table.get(id)[0]):'outside this network';
   if(line!=null||station!=null)put('stLeaders',[
     line!=null?graph.lines[line].name+' · first section · '+dayOf(byLine,line):'',
     station!=null?graph.stops[station].name+' · first connection · '+dayOf(byStop,station):''
   ].filter(Boolean).join('. ')+'.')
 }
 function update(){
   state=training?loop.progress(day()):progress(plan,day(),dig.advance);
   if(training){paint();materials();return}
   const dual=$('stRoads').checked;
   results=reachable(graph,trips,state.opened,dual?roads:null);
   const ref=progress(baseline,day(),dig.advance);
   comparison.waves=graph===base&&$('stPolicy').value==='demand'?results.waves:reachable(base,comparison.fixed,ref.opened,dual?baseRoads:null).waves;
   paint();materials()
 }
 const controls=uses.map((name,i)=>{
   const cell=document.createElement('div'),b=document.createElement('b'),slider=document.createElement('input');
   cell.style.setProperty('--ink',palette[i]);
   slider.type='range';slider.min=0;slider.max=100;slider.value=0;slider.setAttribute('aria-label',name+' percentage');
   slider.oninput=()=>{
     shares[i]=Math.min(+slider.value,100-shares.reduce((a,v)=>a+v,0)+shares[i]);
     materials()
   };
   cell.append(name,b,slider);$('stUses').append(cell);return {b,slider}
 });
 let washDay=0,retest=0;
 $('stSandClock').oninput=()=>{washDay=+$('stSandClock').value;seek(washDay)};
 $('stLastWash').onclick=()=>{washDay=+$('stSandClock').max;seek(washDay)};
 $('stPass').oninput=()=>{
   if(!$('stPass').checkValidity())return;
   dig.yield=$('stPass').valueAsNumber;
   chooseDiameter();rebuild()
 };
 $('stPass').onchange=()=>{$('stPass').value=dig.yield};
 $('stRetest').oninput=()=>{
   if(!$('stRetest').checkValidity())return;
   retest=$('stRetest').valueAsNumber;materials()
 };
 $('stRetest').onchange=()=>{$('stRetest').value=retest};
 const solidRows=[
   ['inTransit','Travelling to the yard'],['queue','Waiting for washing to finish'],
   ['lining','In lining mixes'],['reserved','Saved for later pours'],
   ['held','Held for testing'],['secondary','Separate local trials'],
   ['assigned','Assigned to ideas below'],['unassigned','Surplus at the yard']
 ].map(([key,label],i)=>{
   const bar=document.createElement('i'),row=document.createElement('div'),value=document.createElement('b');
   row.className='stAcross';
   bar.style.background=row.style.borderColor=[...palette,'#c0eca7','#9baeb8'][i];
   row.append(label,value);$('stSolidsRows').append(row);$('stSolidsBar').append(bar);
   return {key,bar,value}
 });
 function showSolids(m){
   const whole=localRun.p.dry*localRun.order.metres;
   put('stWholeCut','The '+dig.yield+'% first pass is a scenario. We need samples to measure it. Across the whole loop, that would leave '+num(whole*(1-dig.yield/100))+' of '+num(whole)+' dry tonnes for further testing. Nothing is written off.');
   put('stDryCheck',m.input?'100% accounted for · '+decimal(m.accounted)+' t':'No material yet');
   put('stBatchAudit',decimal(m.dry)+' t excavated + '+decimal(m.imported)+' t brought in. Water adds '+decimal(m.water)+' t separately. Figures rounded after checking.');
   solidRows.forEach(({key,bar,value})=>{
     bar.style.width=(m.input?100*m[key]/m.input:0)+'%';
     value.textContent=decimal(m[key])+' t'
   });
   put('stLinerSand','Of '+decimal(m.initialHold)+' t held back, '+decimal(m.secondary)+' t move to separate trials. Linings use '+decimal(m.used)+' t from the cut. We assume outside supplies cover the shortfall.');
   const s=m.storage;
   const alert=s?.overflow;
   $('stStorageHold').hidden=!alert;
   if(alert){
     const which={first:'the first pass bunker',held:'the bunker for held and trial stock',both:'both bunkers'}[alert.stream];
     const elapsed=Math.floor(alert.minute/60)+' h '+Math.floor(alert.minute%60)+' min';
     put('stStorageHold','Storage shortfall after '+elapsed+'. Check batch '+num(alert.batch)+' before relying on these times →');
     put('stOverflow','Pause or divert washed batch '+num(alert.batch)+' about '+elapsed+' after the first pour. It would overfill '+which+'. The clock keeps running to show what could happen if more space were available. All later figures are hypothetical.')
   }else put('stOverflow',s?'Both bunkers fit every washed batch in this scenario.':'');
   put('stSpace',s?'At '+decimal(localRun.order.bulk)+' dry tonnes per loose cubic metre, surplus and lining reserves need '+num(s.first)+' m³. Held and trial stock need '+num(s.other)+' m³. Together that covers about '+num(s.volume/3)+' m² at an average depth of 3 m, before access lanes.':'Enter loose dry density in the yard to estimate storage.');
   put('stSpaceGap',s?'One '+decimal(s.binVolume)+' m³ bunker per stream. '+(s.extra>0?'Find another '+num(Math.ceil(s.extra))+' m³ of storage or arrange collection.':'Both fit at this instant.'):'Capacity unknown.')
 }
 $('stSandJump').onclick=()=>training?selectStep('sand'):$('stCut').scrollIntoView({block:'center'});
 $('stStorageHold').onclick=()=>{selectStep('sand');$('stStorage').scrollIntoView({block:'center'})};
 $('stSplit').onclick=()=>{shares.forEach((_,i)=>shares[i]=i<4?17:16);materials()};
 $('stStock').onclick=()=>{shares.fill(0);materials()};
 function materials(){
   const cap=Math.min(1000000,Math.max(0,+$('stCapacity').value));
   const releaseDays=pilot?Math.max(0,day()-localRun.first/1440):day();
   const mat=ledger(state.metres,dig,releaseDays,cap,shares);
   $('stAmity').hidden=true;
   if(training){
     const finish=+$('stProgress').max,density=localRun.order.density;
     const options={retest,release:cap,split:mat.split},now=inventory(day(),options);
     const finalDay=Math.max(finish,Math.ceil(now.last/1440));
     if(day()<finish)washDay=0;
     const clock=Math.min(finalDay,Math.max(day(),washDay));
     const m=clock===day()?now:inventory(clock,options);
     $('stSandClock').max=finalDay;$('stSandClock').value=clock;put('stSandDay',clock);
     $('stLastWash').disabled=clock===finalDay;
     mat.usable=m.free/density;
     mat.available=m.available/density;
     mat.allocated=m.allocations.map(t=>t/density);
     mat.stock=m.unassigned/density;
     const amity=Math.floor(m.allocations[2]*100)/100;
     $('stAmity').hidden=amity<=0;
     $('stAmity').href='spoil.html?tonnes='+amity+'#amity';
     showSolids(m);
   }
   put('stCut',num(mat.gross)+' m³ cut');
   put('stBalance',training?'First pass surplus after lining reserves · '+num(mat.usable)+' m³ at the original ground density. Each batch can leave only after washing and reserving sand for future rings. The release limit applies continuously from then on.':yard().name+' yard · '+dig.yield+'% first pass assumption ('+num(mat.usable)+' m³) · '+num(mat.rest)+' m³ held for testing.');
   put('stAvailable',num(mat.available)+' m³ available');
   controls.forEach(({b,slider},i)=>{
     slider.value=shares[i];b.textContent=shares[i]+'% · '+num(mat.allocated[i])+' m³'
   });
   const left=100-shares.reduce((a,v)=>a+v,0);
   put('stRecipe',(left?left+'% left to assign.':'Fully assigned. Reduce one share to increase another.')+' '+num(mat.stock)+' m³ in stock including '+num(mat.usable-mat.available)+' m³ awaiting release.')
 }
 function paintLoop(){
   const home=yard(),next=state.next;
   const from=inbound?landing:home,to=inbound?home:landing;
   // Compare paths on the completed loop independently of the cutting sequence.
   if(landing){
     const direct=shortest(from,to),remaining=new Set(graph.blocks);
     remaining.delete(direct[0].block);
     const other=shortest(from,to,remaining);
     const path=longWay?other:direct;
     const distance=edges=>km(edges.reduce((n,e)=>n+e.block.length,0));
     const cut=path.every(e=>state.opened.has(e.block));
     preview={from,to,route:cut?path:null,planned:path,legs:[]};
     put('stCircuit',[from.name,...path.map(e=>e.to.name)].join(' → ')+' · '+distance(path)+(cut?' · cut':' · planned'));
     put('stOther',longWay?'Shorter way · '+distance(direct):'Other way · '+distance(other));
   }else{preview=null;put('stCircuit','')}
   $('stSwap').parentElement.hidden=!landing;
   for(const b of $('stLandings').children){
     const stop=graph.stops[+b.value];
     b.setAttribute('aria-pressed',stop===landing);
     b.textContent=stop.name+' · '+km(shortest(home,stop).reduce((n,e)=>n+e.block.length,0))
   }
   const heads=state.counts.map((n,i)=>'Via '+(i===1||mode==='reverse'?plan.steps.at(-1).from:plan.steps[0].to).name+' · '+num(n*localRun.p.width)+' m');
   put('stFace',state.opened.size+' of '+plan.steps.length+' sections lined · '+(next?
     'Next completion · '+next.from.name+(next.meet?' ↔ ':' → ')+next.to.name+' · day '+next.day:'Loop complete.'));
   put('stFronts',heads.join('   /   '));
   put('stInventory',num(state.ready)+' rings finished · '+num(state.stored)+' at the yard · '+num(state.ready-state.stored-state.installed)+' in transit or installing · '+num(state.installed)+' installed');
   const complete=!next&&loopCheck(graph,state.opened);
   $('stReview').hidden=!complete;
   $('stExpand').hidden=!routes().some(l=>l!==pilot&&l.length>0);
   if(complete)put('stReviewText',km(plan.length)+' · '+decimal(localRun.end/1440)+' lining days. Recovery and testing remain open.');
   draw()
 }
 function paint(){
   put('stDay',num(day()));put('stLength',km(state.metres)+' / '+km(plan.length));
   $('stStart').disabled=day()===+$('stProgress').min;
   $('stNext').disabled=$('stEnd').disabled=!state.next;
   if(training){paintLoop();return}
   const w=results.waves[wave],origins=rank(w.trips,'from');
   const start=origins.find(([s])=>s.id===selected)?.[0]||origins[0]?.[0];
   const leaving=w.trips.filter(t=>t.from===start),ends=rank(leaving,'to');
   const end=ends[0]?.[0];
   preview=leaving.find(t=>t.to===end);
   Array.from($('stTimes').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===wave));
   const both=votes.filter(v=>v.mode==='both').length,only=votes.filter(v=>v.mode==='tunnel').length;
   put('stMode','Clean electric only · '+($('stRoads').checked?'Surface trial · '+roads.paths.size+' potential street access points.':'Underground only.')+
     (both+only?' Votes · '+only+' underground only / '+both+' both.':''));
   put('stModes',!$('stRoads').checked?'':num(w.tunnel)+' underground · '+num(w.mixed)+' mixed · '+num(w.road)+' road only · '+num(w.mixed+w.road)+' extra trips with roads.');
   put('stJourneyTotal',num(w.requested)+(w.requested===1?' trip':' trips'));
   const delta=w.connected-comparison.waves[wave].connected;
   put('stDelta',results.waves===comparison.waves?'Try a different build order to compare the same journeys on this day.':
     'Compared with the original demand-first plan at day '+num(day())+' · '+(delta===0?'same number of trips connected':num(Math.abs(delta))+(delta>0?' more':' fewer')+' trips connected')+' this hour.');
   function bars(id,list,base){
     $(id).replaceChildren(...list.slice(0,3).map(([s,n])=>{
       const el=document.createElement(id==='stFrom'?'button':'div'),text=document.createElement('span'),value=document.createElement('b');
       text.textContent=s.name;el.title=s.name;value.textContent=num(n);el.append(text,value);
       el.style.setProperty('--share',100*n/base+'%');
       if(id==='stFrom'){el.setAttribute('aria-pressed',s===start);el.onclick=()=>{selected=s.id;paint()}}
       return el
     }))
   }
   bars('stFrom',origins,w.requested);bars('stTo',ends,ends.reduce((n,p)=>n+p[1],0));
   $('stOrigin').hidden=!start;
   choices('stOrigin',origins.map(([s,n])=>[s.id,'From '+s.name+' · '+num(n)]),start?.id);
   const distance=preview?.route?preview.route.reduce((n,e)=>n+e.block.length,0)+preview.legs.reduce((n,l)=>n+l.length,0):0;
   put('stPair',start?num(ends[0][1])+' example trips to '+end.name+' · '+(preview.route?
     (preview.legs.length?preview.route.length?'Mixed':'Road only':'Tunnel')+' · '+km(distance):'No route at this stage.'):'');
   put('stServed',w.requested?num(w.connected)+' of '+num(w.requested)+' trips connected':'No requested trips');
   put('stMiss',w.requested?num(w.requested-w.connected)+' without a route':'');
   $('stTrack').firstElementChild.style.width=100*w.connected/(w.requested||1)+'%';
   const next=state.next;
   put('stFace',state.opened.size+' / '+plan.steps.length+' sections open · '+(next?
     next.block.line.name+' · '+next.from.name+' → '+next.to.name+' · simulated day '+num(due(next.end))+'.':'All reachable sections complete.')+
     (plan.excluded?' '+plan.excluded+' sections isolated from this yard.':''));
   const changes=results.bookings.some(t=>t.changes.length);
   $('stCompare').disabled=!changes;
   put('stException',!changes?'No connected trips switch lines at this stage across the three hours.':
     'Tests all three hours on both example days.');
   draw()
 }
 $('stCompare').onclick=()=>{
   stop();
   const days=pops.map(n=>{
     return reachable(graph,exampleTrips(graph,n),state.opened,$('stRoads').checked?roads:null).bookings
   });
   const method=$('stPolicy').selectedOptions[0].textContent+($('stRoads').checked?' · Tunnels and roads. Street-only trips excluded.':' · Underground only.')+' Example morning, midday and evening trips.';
   junctions.open({graph:openGraph(graph,state.opened),days,method,day:+$('stPop').value?'peak':'normal',
     summary:'Day '+num(day())+' · '+state.opened.size+' open sections · '+method})
 };
 function draw(){
   if(!box.open||!state||$('stContent').hidden)return;
   $('stStreetCredit').hidden=training||!$('stRoads').checked;
   drawPlan(graph,state,yard(),preview,!training&&$('stRoads').checked?roads:null,training);
   put('stRoute',preview?'A   '+preview.from.name+'\nB   '+preview.to.name:training?'Mallon Street · '+(loop?mode==='both'?'Two drives':'One drive':'On hold'):'No trips this hour')
 }
 new ResizeObserver(draw).observe($('stCanvas'));
 return {open:show,close:()=>box.close(),get launch(){return mode},set launch(m){mode=southYard&&m==='both'?'forward':m},
   get trial(){return training&&localRun?{single,pair,signature}:null}}
}

function drawPlan(graph,state,yard,trip,roads,training){
 const canvas=$('stCanvas'),c=canvas.getContext('2d');
 const w=canvas.clientWidth,h=canvas.clientHeight;
 if(!w||!h)return;
 const ratio=Math.min(devicePixelRatio,2);
 canvas.width=w*ratio;canvas.height=h*ratio;c.scale(ratio,ratio);
 const points=graph.lines.flatMap(l=>l.path);
 const xs=points.map(p=>p.x),zs=points.map(p=>p.z);
 const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
 const margin=training&&w>230?86:54;
 const k=Math.min((w-margin)/(x1-x0||1),(h-50)/(z1-z0||1));
 const xy=p=>[w/2+(p.x-(x1+x0)/2)*k,h/2+(p.z-(z1+z0)/2)*k];
 c.lineJoin=c.lineCap='round';
 function line(b,colour,width,from=0,to=b.length){
   const sample=d=>b.line.sample(b.line.loop?(b.at+d)%b.line.length:b.at+d);
   c.strokeStyle=colour;c.lineWidth=width;c.beginPath();
   const n=Math.max(2,Math.ceil((to-from)*k/3));
   for(let i=0;i<=n;i++)c.lineTo(...xy(sample(from+(to-from)*i/n)));
   c.stroke()
 }
 function dot(p,r,colour){
   c.beginPath();c.arc(...xy(p),r,0,Math.PI*2);c.fillStyle=colour;c.fill();c.strokeStyle='#071b24';c.lineWidth=1.25;c.stroke()
 }
 if(roads){
   c.strokeStyle='#e5b9ff91';c.lineWidth=1;c.beginPath();
   for(const {a,b} of roads.streets){c.moveTo(...xy(a));c.lineTo(...xy(b))}
   c.stroke()
 }
 for(const b of graph.blocks)line(b,'#456372',2.5);
 for(const b of state.opened)line(b,'#69edc2',3);
 const next=state.next;
 for(const {block,from,to} of state.partials||[])line(block,'#ffc16b',4,from,to);
 if(next&&state.partial){
   const b=next.block,reverse=next.from===b.b;
   line(b,'#ffc16b',4,reverse?b.length-state.partial:0,reverse?b.length:state.partial)
 }
 for(const s of graph.stops)dot(s,s.lines.size>1?4:2.5,s.edges.some(e=>state.opened.has(e.block))?'#99ffda':'#7c96a2');
 const [x,y]=xy(yard);
 c.strokeStyle='#ffbe6c';c.lineWidth=2;c.strokeRect(x-6,y-6,12,12);
 c.font='bold 12px Segoe UI, sans-serif';c.textAlign='center';c.textBaseline='middle';
 c.fillStyle='#93adba';c.fillText('N ↑',23,14);
 if(training&&w>230){
   for(const s of graph.stops){
     const [u,v]=xy(s),label=s.name.replace(' Park & Ride','');
     const r=c.measureText(label).width/2+5;
     const tx=Math.min(w-r,Math.max(r,u)),ty=v<h/2?v-18:v+18;
     c.fillStyle='#071b24';c.fillRect(tx-r,ty-9,r*2,18);
     c.fillStyle='#e8f9ff';c.fillText(label,tx,ty)
   }
 }
 if(!trip)return;
 const path=trip.route||trip.planned||shortest(trip.from,trip.to);
 if(path){
   c.setLineDash(trip.route?[]:[4,6]);
   for(const e of path)line(e.block,'#b3ceff',2);
   c.setLineDash([])
 }
 for(const leg of trip.legs){
   c.strokeStyle='#edaaff';c.lineWidth=3;c.beginPath();
   for(const p of leg.path)c.lineTo(...xy(p));
   c.stroke()
 }
 const a=xy(trip.from),b=xy(trip.to);
 const close=Math.hypot(a[0]-b[0],a[1]-b[1])<25;
 for(const [i,p] of [trip.from,trip.to].entries()){
   const [u,v]=xy(p),offset=close?(i?14:-14):0;
   c.fillStyle='#dceaff';c.fillRect(u+Math.min(0,offset),v-1,Math.abs(offset),2);
   c.beginPath();c.arc(u+offset,v,10,0,2*Math.PI);c.fill();c.strokeStyle='#0c2733';c.stroke();
   c.fillStyle='#0c2733';c.fillText('AB'[i],u+offset,v)
 }
}
