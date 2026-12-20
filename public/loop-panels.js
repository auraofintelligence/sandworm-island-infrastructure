export const steps=`
<nav id="stSteps" aria-label="Dunwich study">
<button value="route">1 · Route</button><button value="pace">2 · Pace</button>
<button value="proof">3 · Tests</button><button value="price">4 · Cost</button>
</nav>`
export const findings=`
<div id="stEvidence">
 <small>Recovery · unresolved</small>
 <h3>How does the machine get out?</h3>
 <p id="stExit"></p>
 <label>Method to investigate<select id="stMethod">
  <option>Return to the surface</option><option>Reception pit</option><option>Remote dismantling</option>
 </select></label>
 <p id="stProof"></p>
 <h3>Keep people above ground</h3>
 <p>Prove remote cutting, ring placement, belt extension and inspection in a surface rig. Simulate a jam, water ingress and loss of power or signal. Demonstrate a safe stop, isolation and recovery without entry. If any fault needs a person underground, stop and redesign.</p>
 <p>Record interruptions, surface staffing and emergency costs. No automatic speed gain or safety saving is included.</p>
 <a href="https://www.safeworkaustralia.gov.au/safety-topic/hazards/tunnelling" target="_blank" rel="noopener">Tunnelling risks · Safe Work Australia ↗</a>
</div>
<div id="stLab">
 <small>Materials · proposed chemistry lab</small>
 <h3>Can the lining leave the mould?</h3>
 <p id="stLabMix"></p>
 <p>Compare a reference mix with geopolymer batches using tested local sand. Measure strength at lifting age, repeat across batches and check later strength, permeability and durability in local groundwater. Require independent review and full segment tests.</p>
 <p id="stCureTest"></p>
 <a id="stLabPlan" href="materials.html#lab" target="_blank" rel="noopener">Open the lab test plan ↗</a>
</div>
<div id="stEstimate">
 <small>Australian fabrication · estimate in progress</small>
 <h3>What would the whole loop cost?</h3>
 <p id="stBasis"></p><p id="stCoverage" role="status"></p><p id="stTotal"></p>
 <button id="stSavePrices">Download quote sheet (CSV)</button>
 <p>Send the same drawings and scope to two suppliers. Ask for delivery to Straddie, lead time, validity and exclusions. Enter Australian dollars excluding GST. Use a separate package for freight if it’s excluded from the other rates.</p>
 <p>Model quantities assume no waste or rejects. Reconcile against trial logs before tender. Check the station count and price equipment individually if sites differ. Financing and ongoing passenger operations are separate.</p>
 <a href="business.html#machine-cost" target="_blank" rel="noopener">Price the machine by component ↗</a>
 <p id="stReprice"></p>
 <p>Download before leaving or changing the design. Entries stay in this tab only.</p>
 <div id="stPrices"></div>
</div>`

export function exitReview(method,run,loop,home){
 const pair=run.faces.length===2
 const meet=loop.directed.find(s=>s.meet)
 const target=meet?'between '+meet.from.name+' and '+meet.to.name:'at a section boundary'
 const distance=run.faces[0].length*run.p.width
 const place=pair?'Two drives split the ring order. Their calculated meeting point is '+target+', '+Math.round(distance).toLocaleString('en-AU')+' m along the first drive. No recovery site has been identified there.':'One machine returns to '+home+'. The map closes a line underground. It does not draw a ramp or show room for a second opening.'
 const proof=[
  'Survey separate downhill and uphill paths. Check depth, turning radius, grades, ground cover and room for the full machine to emerge without crossing the launch. Price the connection between the two ends.',
  'Identify land and groundwater controls. Check pit dimensions, access and crane reach against the heaviest lift. Prove remote rigging and a way to close the gap afterwards.',
  'Compare the largest removable module with the '+run.order.inner.toFixed(2)+' m internal lining and the space left by rails and services. Demonstrate remote separation, support and transport through every bend.'
 ][method]
 return {place,proof:proof+(pair?' Both machines need an exit before the drives meet.':'')}
}
