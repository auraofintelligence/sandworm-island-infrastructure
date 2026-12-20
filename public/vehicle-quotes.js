const fields=[
 ['car','Self-driving car · A$ each'],
 ['roadway','Roadway · A$ per km'],
 ['pod','Rail pod · A$ each'],
 ['track','Rail equipment · A$ per km'],
 ['power','Electricity · A$ per kWh (optional)']
]
const number=n=>n.toLocaleString('en-AU',{maximumFractionDigits:2})
const dollars=n=>'A$'+number(n)
const cents=n=>{
 const value=Math.round(n*100)
 if(!Number.isSafeInteger(value))throw RangeError('Check the size of your quotes.')
 return value/100
}

// Each installed rate covers both directions along one route kilometre.
// The simulated energy already includes empty running and charging losses.
export function quoteTotals(road,rail,metres,quotes={}){
 const price={}
 for(const [key] of fields){
  const v=quotes[key]
  if(v==null||typeof v==='string'&&!v.trim())continue
  if(!['string','number'].includes(typeof v)||!Number.isFinite(+v)||+v<0)throw RangeError('Enter a price of zero or more.')
  price[key]=+v
 }
 if(!Number.isFinite(metres)||metres<0||[road,rail].some(r=>!Number.isSafeInteger(r.pods)||r.pods<0||
   !Number.isSafeInteger(r.served)||r.served<0||!Number.isFinite(r.kWh)||r.kWh<0))throw RangeError('Check the route and fleet data.')
 const km=metres/1000
 const roadway=price.roadway==null?null:cents(km*price.roadway)
 const cars=price.car==null||roadway==null?null:cents(road.pods*price.car+roadway)
 const pods=price.pod==null||price.track==null?null:cents(rail.pods*price.pod+km*price.track)
 return {km,cars,pods,difference:cars==null||pods==null?null:cents(cars-pods),
  parity:road.pods&&pods!=null&&roadway!=null?(pods-roadway)/road.pods:null,
  carPower:price.power==null?null:cents(road.kWh*price.power),
  podPower:price.power==null?null:cents(rail.kWh*price.power),
  differentService:road.served!==rail.served||road.asked!==rail.asked}
}

export function vehicleQuotes(host){
 host.classList.add('vehicle-quotes')
 host.innerHTML='<p>Enter supplier quotes for the vehicles and each kilometre of installed equipment. Include both directions and sidings.</p>'+
  '<div class="vehicle-quote-fields">'+fields.map(([key,label])=>
   '<label>'+label+'<input name="'+key+'" type="number" min="0" step="any" inputmode="decimal"></label>').join('')+'</div>'+
  '<p class="vehicle-quote-result" role="status"></p><p class="vehicle-quote-warning" hidden></p>'+
  '<p class="vehicle-quote-note">Price tunnel size, excavation, stations, safety systems, charging equipment and maintenance separately. These costs can differ.</p>'
 const inputs=[...host.querySelectorAll('.vehicle-quote-fields input')]
 const output=host.querySelector('.vehicle-quote-result'),warning=host.querySelector('.vehicle-quote-warning')
 let day
 function render(){
  if(!day)return
  const {road,rail,metres}=day
  warning.hidden=true
  if(!road.asked&&!rail.asked){output.textContent='Call a vehicle or simulate a day to compare costs for that demand.';return}
  try{
   if(inputs.some(input=>!input.validity.valid))throw RangeError('Enter a price of zero or more.')
   const r=quoteTotals(road,rail,metres,Object.fromEntries(inputs.map(input=>[input.name,input.value])))
   const lines=[number(r.km)+' km · '+number(road.pods)+' cars'+(r.cars==null?'':' with roadway '+dollars(r.cars))+
    ' · '+number(rail.pods)+' pods'+(r.pods==null?'':' with rail '+dollars(r.pods))+'.']
   if(r.difference!=null)lines.push(r.difference===0?'The two quotes match.':
    (r.difference<0?'The car option':'The rail option')+' costs '+dollars(Math.abs(r.difference))+' less up front.')
   if(r.parity!=null)lines.push(r.parity<0?'The roadway alone exceeds the rail total.':'Upfront costs match at about '+dollars(r.parity)+' per car.')
   if(r.carPower!=null)lines.push('Electricity for this day · cars '+dollars(r.carPower)+' · pods '+dollars(r.podPower)+'.')
   if(r.differentService)warning.textContent='Different service levels. Cars carried '+number(road.served)+' passenger trips and pods carried '+number(rail.served)+'.'
   warning.hidden=!r.differentService
   output.textContent=lines.join(' ')
  }catch(error){output.textContent=error.message}
 }
 host.addEventListener('input',render)
 return {update(road,rail,metres){
  // Keep the five quotes while the selected day or route changes.
  day={road,rail,metres}
  render()
 }}
}
