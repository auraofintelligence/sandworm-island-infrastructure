// Grid-side kW per point. Circuit energy is drawn on the battery side.
export const powerFields=[
 ['travel','Driving (kWh per pod km)',0.35,0.01,50],
 ['cold','Extra cooling (kWh per cold trip)',0.25,0,50],
 ['rate','Charger input (kW)',30,0.1,500],
 ['supply','Power available to chargers (kW)',120,0,100000],
 ['eff','Charging efficiency (%)',90,1,100],
 ['usable','Battery after reserve (kWh)',15,0.1,500]
]
export function power(d,c){
 for(const [key,, ,min,max] of powerFields)if(!Number.isFinite(c[key])||c[key]<min||c[key]>max)throw Error('Check the power assumptions.')
 const {trips,vehicleKm,chargers,minutes,peakCharging,coldTrips=0}=d
 if(![trips,vehicleKm,chargers,minutes,peakCharging,coldTrips].every(n=>Number.isFinite(n)&&n>=0)||peakCharging>chargers||coldTrips>trips||(!trips&&vehicleKm))throw Error('Check traffic totals.')
 const eff=c.eff/100,pack=vehicleKm*c.travel+coldTrips*c.cold
 const grid=pack/eff,peak=peakCharging*c.rate
 const perPoint=peakCharging?Math.min(c.rate,c.supply/peakCharging):0
 const largest=(trips?vehicleKm/trips*c.travel:0)+(coldTrips?c.cold:0)
 const needed=largest?60*largest/(eff*perPoint):0
 return {pack,grid,peak,connected:chargers*c.rate,largest,needed,
   packOK:largest<=c.usable,dwellOK:needed<=minutes,steadyOK:grid<=Math.min(c.supply,c.rate*chargers)}
}
if(typeof document!=='undefined'){
 const root=document.getElementById('podPower')
 const fmt=n=>n.toLocaleString('en-AU',{maximumFractionDigits:2})
 let demand
 root.innerHTML='<h3>Recharge at Mallon</h3><p>Pods pull into charging bays off the running line. Keep the waste bay separate when waste runs. Try different power limits for the same set of trips.</p><div class="traffic-inputs"></div><div role="status"></div><p>Trial inputs only. Measure loaded and empty journeys, cooling through delays and battery acceptance. Each visit assumes full charging time with equal power sharing. Include plug time, cleaning and any taper in a physical trial. Building loads and future generation are excluded.</p>'
 const inputs=powerFields.map(([key,label,value,min,max])=>{
   const el=document.createElement('input'),box=document.createElement('label')
   Object.assign(el,{type:'number',min,max,value,step:'any',required:true})
   box.append(label,el);root.querySelector('div').append(box)
   return [key,el]
 })
 const status=root.querySelector('[role=status]')
 function render(){
  if(!demand)return
  status.replaceChildren()
  const row=(tag,str)=>{const el=document.createElement(tag);el.textContent=str;status.append(el)}
  const c=Object.fromEntries(inputs.map(([k,el])=>[k,el.valueAsNumber]))
  let r
  try{r=power(demand,c)}catch(e){return row('p',e.message)}
  const {trips,coldTrips,vehicleKm,peakCharging,minutes,chargers}=demand
  if(!trips)return row('p','No completed circuits. Resolve the track or fleet constraint first.')
  row('h3',fmt(r.grid)+' kWh from the grid per hour of trips')
  row('p',trips+' circuits including empty returns · '+fmt(vehicleKm)+' pod km · '+coldTrips+' refrigerated loads. Batteries use '+fmt(r.pack)+' kWh. Charging loses '+fmt(r.grid-r.pack)+' kWh.')
  row('p',chargers+' points could draw '+fmt(r.connected)+' kW together. The schedule overlaps up to '+peakCharging+' visits, requesting '+fmt(r.peak)+' kW before sharing. Some visits can finish after the hour.')
  const meter=document.createElement('meter')
  meter.style.width='100%';meter.max=Math.max(1,r.peak,c.supply);meter.value=Math.min(r.peak,c.supply)
  meter.setAttribute('aria-label','Power allocated during peak demand in kilowatts');status.append(meter)
  row('p','Peak allocation · '+fmt(meter.value)+' kW. The largest trip needs '+fmt(r.largest)+' kWh back in '+minutes+' minutes.')
  if(!r.packOK)row('strong','Battery too small for one circuit. ')
  if(!r.steadyOK)row('strong','Average demand exceeds charging capacity. ')
  if(!r.dwellOK)row('strong',Number.isFinite(r.needed)?'Allow at least '+Math.ceil(r.needed)+' minutes under peak sharing. Increase the service time under Depot and rerun.':'No charging time or supply available.')
  if(r.packOK&&r.dwellOK&&r.steadyOK)row('strong','The example covers each return under these assumptions.')
  else row('p','Treat the traffic counts above as an upper bound until this check passes.')
 }
 document.addEventListener('pod-demand',e=>{demand=e.detail;render()})
 root.addEventListener('input',e=>{e.stopPropagation();render()})
}
