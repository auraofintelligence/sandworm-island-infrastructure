import {advance,ledger,binVolume,progress} from './mallon-production.js?v=2'

// Keep errors in separate physical accounts. A missing reading never proves balance.
const close=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-y)<=1e-8*Math.max(1,Math.abs(x),Math.abs(y))
const known=x=>Number.isFinite(x)&&x>=0
const whole=(n,limit)=>Number.isInteger(n)&&n>=0&&n<limit
const filled=new Set(['mix','cure','ready','load'])
const parked=new Set(['load','waiting','seal','stock','feed'])
export function checkYard(s,limits={},a=ledger(s)){
 const {plan:p,d,active,t}=s
 const faults=[],unknown=[],constraints=[]
 const check=(valid,note)=>{if(!valid)faults.push(note)}
 const area=Math.PI*d.diameter*d.diameter/4
 const ring=Math.PI*(d.outer*d.outer-d.inner*d.inner)*p.width/4
 check(close(p.volume,ring)&&close(p.rings*p.width,d.metres)&&d.inner>0&&d.inner<d.outer&&d.outer<=d.diameter,'Check the lining dimensions against the cut.')
 check(a.check&&s.started===s.done+active.length&&s.done===s.history.length&&s.started<=p.rings&&s.done<=s.shipped&&s.shipped<=s.started,'Ring or segment count mismatch.')
 const moulds=new Set(),berths=new Set(),drives=new Set(),ids=new Set()
 let mixing=0,loading=0,checking=0,feeding=0,partial=0
 for(const j of active){
  check(!ids.has(j.id)&&whole(j.id-1,s.started),'A ring identifier is missing or repeated.');ids.add(j.id)
  if(filled.has(j.stage)){
   const place=j.bay*p.beds+j.bed
   check(whole(j.bay,d.bays)&&whole(j.bed,p.beds)&&!moulds.has(place),'Two jobs share a mould or a mould is outside the yard.')
   moulds.add(place)
  }
  if(d.linerTrial&&parked.has(j.stage)){
   const place=3*j.buffer+j.slot
   check(whole(j.slot,3)&&whole(j.buffer,d.bays)&&!berths.has(place),'A roller berth is double booked or out of bounds.')
   berths.add(place)
  }
  if(j.stage==='install'){
   check(whole(j.drive-1,d.machines)&&!drives.has(j.drive),'Two rings on one machine or drive unavailable.')
   drives.add(j.drive)
  }
  if(j.stage==='mix'){mixing++;partial+=1-progress(j,t,d)}
  if(j.stage==='load')loading++
  if(j.stage==='seal')checking++
  if(j.stage==='feed')feeding++
 }
 check(mixing<=1&&loading<=1&&checking<=1&&feeding<=1,'A shared machine is booked twice.')
 check(close(a.volume,(s.started-partial)*ring),'Mixed volume disagrees with completed and partial pours.')
 check(a.excavated>=0&&a.excavated<=d.metres+1e-7,'Excavation exceeds the order.')
 const dry=area*a.excavated*d.density
 check(known(d.density)&&d.density>0&&d.yield>=0&&d.yield<=100&&a.dryReceived>=-1e-7&&a.dryReceived<=dry+1e-7&&
   close(a.recovered,a.dryReceived*d.yield/100)&&close(a.dryReceived,a.recovered+a.reject)&&
   close(a.recovered,s.reuse+a.surplus)&&a.surplus>=-1e-7&&a.reject>=-1e-7,'Dry solids do not balance.')
 if(d.water==null)unknown.push('Water content missing.')
 else check(known(d.water)&&close(a.wet,dry*(1+d.water/100))&&close(a.wet,a.received+a.inTransit)&&
    close(a.received,a.dryReceived+a.waterOut)&&close(a.waterOut,a.dryReceived*d.water/100)&&a.inTransit>=-1e-7,'Water and wet sand do not balance.')
 if(d.sandDose==null){
  if(limits.supply!=null)constraints.push('Enter a sand dose in Production to check supply.')
  else unknown.push('Sand recipe missing.')
 }
 else{
  check(known(d.sandDose)&&known(s.imported)&&known(s.reuse)&&close(s.started*ring*d.sandDose,s.reuse+s.imported),'Sand booked for pours exceeds or falls short of the recipe.')
  if(d.curedDensity!=null)check(d.sandDose<=d.curedDensity,'Sand alone exceeds the mass of the cured ring.')
  if(limits.supply!=null){
   if(!known(limits.supply))constraints.push('Check opening stock and supply.')
   else if(s.imported>limits.supply+1e-7)constraints.push('Booked pours need '+Math.ceil((s.imported-limits.supply)*100)/100+' more dry tonnes. Check supply.')
  }else if(s.imported>0)unknown.push('External sand supply assumed.')
 }
 for(const [name,dose,stock,units] of [
    ['Binder',limits.binder,limits.binderLimit,s.started*ring],
    ['Grout',limits.grout,limits.groutLimit,(s.done+drives.size)*p.width]
 ]){
   if(dose==null&&stock==null){unknown.push(name+' dose missing.');continue}
   if(!known(dose)){constraints.push('Enter a valid '+name.toLowerCase()+' dose.');continue}
   if(stock==null){if(dose>0)unknown.push(name+' supply assumed.');continue}
   if(!known(stock))constraints.push('Check available '+name.toLowerCase()+'.')
   else if(units*dose>stock*1000+1e-6)constraints.push(name+' short by '+Math.ceil(units*dose-stock*1000)+' kg. Check supply.')
 }
 if(d.curedDensity!=null&&d.sandDose!=null&&known(limits.binder)){
  check(d.sandDose+limits.binder/1000<=d.curedDensity+1e-8,'Dry sand and binder exceed the cured mass. Check the mix.')
 }
 if(mixing)check(close(ring*60,p.pour*d.batchRate),'Mixing time disagrees with rated output.')
 if(drives.size&&d.water!=null){
  const wetRate=drives.size*area*p.width*d.density*(1+d.water/100)*60/p.step
  check(wetRate<=d.wetRate+1e-7,'Active drives exceed the shared wet return capacity.')
 }
 if(d.curedDensity==null)unknown.push('Weigh cured pieces before checking lift loads.')
 if(!d.bulk)unknown.push('Dry bulk density missing. Storage capacity unknown.')
 const bins=[a.reject,a.surplus].map((mass,i)=>{
   const name=i?'Recovered sand':'Residue'
   const volume=d.bulk>0?Math.max(0,mass)/d.bulk:null
   const extra=(i?limits.sand:limits.residue)??0
   if(!known(extra))constraints.push('Check extra storage for '+name.toLowerCase()+'.')
   else if(volume!=null&&volume>binVolume+extra+1e-7)constraints.push(name+' storage full. Allow extra space or reduce the run.')
   return {name,mass,volume,extra,fill:volume==null?null:volume/binVolume}
 })
 if(p.stop||p.hold)unknown.push(p.stop||p.hold)
 return {faults,constraints,unknown,bins,moulds:moulds.size,berths:berths.size,stop:faults[0]||constraints[0]||''}
}

// Between events receipts can only increase. Check the peak just before the
// next pour withdraws stock, even if a long time jump skips the whole batch.
export function checkedAdvance(s,target,limits={}){
 let status=checkYard(s,limits)
 while(!status.stop&&s.t<target&&Number.isFinite(s.next)){
  const end=Math.min(target,s.next)
  if(end<=s.t)return 'Clock failed to advance.'
  if(s.d.bulk&&s.pendingSpoil.length){
   const exceeds=t=>{
    const a=ledger({...s,t})
    return [a.reject,a.surplus].findIndex((v,i)=>v/s.d.bulk>binVolume+((i?limits.sand:limits.residue)??0)+1e-7)
   }
   const i=exceeds(end)
   if(i>=0){
    let low=s.t,high=end
    for(let step=0;step<42;step++){
      const mid=(low+high)/2
      if(exceeds(mid)>=0)high=mid
      else low=mid
    }
    const full=exceeds(high)
    if(low<s.next)advance(s,low)
    return status.bins[full<0?i:full].name+' storage full. Add space in the ledger before continuing.'
   }
  }
  advance(s,end)
  status=checkYard(s,limits)
 }
 return status.stop
}

// Scaled to the two 4.77 × 7.8 × 1.8 m cavities in mallon-equipment.
export function binMarkers(T,plant){
 const frames=[6.9,12.4].map(x=>{
   const shape=new T.BoxGeometry(4.77,1.8,7.8)
   const wire=new T.LineSegments(new T.EdgesGeometry(shape),new T.LineBasicMaterial({color:0x86fbd8,depthTest:false}))
   shape.dispose()
   wire.position.set(x,1.4,10.1);wire.renderOrder=7;plant.add(wire)
   return wire
 })
 return (bins,on)=>{
  frames.forEach((wire,i)=>{
   const f=bins[i].fill
   wire.visible=on
   wire.material.color.setHex(f==null?0xdddddd:f>=.99999?0xff6138:f>=.8?0xffcb60:0x86fbd8)
  })
 }
}
