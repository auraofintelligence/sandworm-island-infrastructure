// One route, however many bores it needs, against one added highway lane.
const kmPerMile=1.609344
const known=n=>Number.isFinite(n)&&n>=0
const positive=n=>known(n)&&n>0
const amount=n=>known(n)?n:null
const fmt=(n,d=2)=>n.toLocaleString('en-AU',{maximumFractionDigits:d})
const cash=n=>known(n)?'A$'+fmt(n):'Unpriced'

export function benchmark({km,road,basis='mile',bores=1,civil,systems,stations,fleet,allowance}={}){
  if(!positive(km)||!positive(km*1000)||!positive(km/kmPerMile))return null
  const miles=km/kmPerMile
  const metres=Number.isSafeInteger(bores)&&bores>=1?amount(km*1000*bores):null
  const roadMiles=basis==='mile'?miles:basis==='km'?km:null
  const lane=positive(road)&&roadMiles?amount(road*roadMiles):null
  const extras=[systems,stations,fleet,allowance].every(known)
    ?amount(systems*km*1000+stations+fleet+allowance):null
  const available=known(lane)&&known(extras)?lane-extras:null
  const ceiling=positive(metres)&&known(available)?amount(available/metres):null
  const build=known(extras)&&known(civil)&&positive(metres)?amount(civil*metres+extras):null
  const difference=known(lane)&&known(build)?lane-build:null
  const perMile=n=>known(n)?amount(n/miles):null
  return {miles,metres,lane,build,ceiling,available,difference,laneRate:perMile(lane),routeRate:perMile(build)}
}

// A separate, undiscounted check. Count actual use of the seats over distance
// so that a passenger making a short trip never counts as a full-route ride.
export function passengerUse(capital,years,{seats,load,annual,renewals}={}){
  if(!positive(seats)||!known(load)||load>100||!Number.isSafeInteger(years)||years<=0)return null
  const movement=amount(seats*(load/100)*years)
  if(movement===null)return null
  const total=[capital,annual,renewals].every(known)?amount(capital+annual*years+renewals):null
  return {movement,perKm:movement>0&&known(total)?amount(total/movement):null}
}

function field(name,title,min=0,options='step="any"'){
  return `<label>${title}<input type="number" name="${name}" min="${min}" ${options} placeholder="—"></label>`
}
const uses=[
  ['seats','Seat-km offered each year',0],
  ['load','Distance-weighted occupancy (%)',0,'step="any" max="100"'],
  ['annual','Operations and upkeep (A$/year)'],
  ['renewals','Renewals over the period (A$)']
]

export function mountBenchmark(host,initialKm=kmPerMile){
  host.innerHTML=`
    <div class="kicker">Brisbane · Capital cost target</div>
    <h2>Could a mile of tunnel cost less than one highway lane?</h2>
    <p>Compare the complete pod route with adding one lane over the same distance. Start with a local highway estimate. The aim is to beat that figure. Both projects still need prices.</p>
    <form class="bb-sheet" autocomplete="off">
      <div class="bb-inputs">
        ${field('km','Corridor length (km)')}
        ${field('road','One highway lane (A$)')}
        <label>Highway quote basis<select name="basis"><option value="mile">Per lane-mile</option><option value="km">Per lane-km</option></select></label>
      </div>
      <div class="bb-results" role="status">
        <div><span>Highway · one lane-mile</span><strong data-road></strong></div>
        <div><span>Sandworm · one route mile</span><strong data-route></strong></div>
        <div><span>Break-even civil rate per bored metre</span><strong data-ceiling></strong></div>
        <p data-compare></p>
      </div>
      <details open><summary>Price the tunnel route</summary>
        <p>Use quotes in Australian dollars for the same year. Leave unknowns blank. Enter zero only for a verified exclusion or an item already included elsewhere.</p>
        <div class="bb-inputs">
          ${field('bores','Parallel bores per route',1,'step="1" value="1"')}
          ${field('civil','Excavation and lining (A$/bored m)')}
          ${field('systems','All systems (A$/route m)')}
          ${field('stations','Stations and portals (A$ total)')}
          ${field('fleet','Initial vehicle fleet (A$ total)')}
          ${field('allowance','Other works and allowances (A$ total)')}
        </div>
        <p data-quantity></p>
        <p>Include TBM costs and spoil handling in civil works. Systems cover guides, power, controls, ventilation and safety across all bores. Allow for land, utilities, design, approvals, testing and risk. Recheck fixed totals after changing the length.</p>
      </details>
      <details><summary>What makes the comparison fair?</summary>
        <p>Use one extra lane on a comparable corridor. Allocate its share of earthworks, drainage, structures, junctions, land, traffic management, utilities and risk. Match tax and contingency treatment. A resurfacing rate or the full price of a multi-lane road would distort the result.</p>
        <p>One mile is 1.609344 km. Multiply the lane rate by the corresponding distance. Subtract every tunnel cost except excavation and lining, then divide the balance by total bored metres. That is the civil rate for a tie. A lower rate beats the capital target.</p>
        <p>The tunnel total includes its initial vehicles. A lane quote usually excludes private vehicles. State these boundaries when sharing results. For a network with different bore sizes, use length-weighted rates or price each corridor separately and count shared assets once.</p>
      </details>
      <details><summary>Compare passenger use and lifetime costs separately</summary>
        <p>A mile of infrastructure says little about how many people it moves. Multiply seats per vehicle by vehicle-km for a full year, including empty returns. Occupancy is the share of those seat-km used by passengers.</p>
        ${field('years','Common study period (years)',1,'step="1"')}
        <div class="bb-use">${[['lane','Highway lane'],['build','Pod route']].map(([key,label])=>`
          <fieldset><legend>${label}</legend>
          ${uses.map(([id,...args])=>field(key+id,...args)).join('')}
          <p data-${key} role="status"></p></fieldset>`).join('')}
        </div>
        <p>Divide initial capital, operating costs and renewals by passenger-km over the same years. This simple test holds annual use constant and excludes discounting, financing and residual value. Check peak queues, direction, access and vehicle costs before comparing services.</p>
      </details>
    </form>`
  const form=host.querySelector('.bb-sheet')
  const read=key=>form.elements.namedItem(key).valueAsNumber
  const write=(key,text)=>{form.querySelector('[data-'+key+']').textContent=text}
  function update(){
    const values=Object.fromEntries(['km','road','bores','civil','systems','stations','fleet','allowance'].map(k=>[k,read(k)]))
    const result=benchmark({...values,basis:form.elements.namedItem('basis').value})
    write('road',cash(result?.laneRate))
    write('route',cash(result?.routeRate))
    write('ceiling',result?.available<0?'No room in budget':cash(result?.ceiling))
    const margin=result?.difference
    const distance=result?fmt(result.miles,4)+' miles':''
    let summary='Enter a positive corridor length.'
    if(result){
      summary=distance+' · '
      if(Number.isFinite(margin)){
        const delta=Math.round(Math.abs(margin)*100)/100
        summary+=(delta===0?'Equal to the nearest cent':cash(delta)+(margin>0?' below':' above')+' the one-lane cost')+' over the full distance.'
      }else if(!known(result.lane))summary+='Enter a positive price for one highway lane.'
      else if(result.available<0)summary+='Other route costs alone exceed the lane by '+cash(-result.available)+'.'
      else if(!known(result.ceiling))summary+='Complete the non-civil costs and bore count to find the civil rate that would match the lane.'
      else summary+='Enter the civil quote to compare full capital costs.'
    }
    write('compare',summary)
    write('quantity',positive(result?.metres)?fmt(result.metres,3)+' bored m · '+cash(result.build)+' for the route · '+cash(result.lane)+' for one lane':'Check length and enter a whole number of bores.')
    for(const key of ['lane','build']){
      const use=passengerUse(result?.[key],read('years'),Object.fromEntries(uses.map(([k])=>[k,read(key+k)])))
      write(key,!use?'Enter years, seat-km and occupancy.':!use.movement?'No passenger movement.':
        fmt(use.movement)+' passenger-km · '+(known(use.perKm)?'A$'+fmt(use.perKm,4)+' per passenger-km':'Complete costs to compare.'))
    }
  }
  function setDistance(km){
    form.elements.namedItem('km').value=positive(km)?String(km):''
    update()
  }
  form.onsubmit=e=>e.preventDefault()
  form.oninput=update
  setDistance(initialKm)
  return setDistance
}
