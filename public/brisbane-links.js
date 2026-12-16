import {trip} from './smbi-passenger.js'
import {brisbaneCuts,clearDiameter,liningDiameter} from './brisbane-model.js?v=threefleets'

// Horizontal coordinates are local to the right-facing arc. A single car
// can carry its flat across x=0. Paired cars keep the whole centre gap.
export const seatMockup=Object.freeze({width:.56,top:.60,bottom:-.391})
export const dimensions={cut:3,gap:.20,mount:.12,width:.75,height:1.36,lanes:2,offset:null}
export function section(options={}){
  const {cut,gap,mount,width,height,lanes,offset}={...dimensions,...options}
  if(!brisbaneCuts.includes(cut)||![1,2].includes(lanes)||
     ![gap,mount,width,height].every(v=>Number.isFinite(v)&&v>0)||
     gap>.6||mount>.22||mount<.08||
     (offset!==null&&(!Number.isFinite(offset)||offset<0||offset>65)))throw RangeError('Invalid pod dimensions')
  const r=clearDiameter(cut)/2,p=r-mount,skin=.04,inside=p-skin
  const halfSpan=Math.sqrt(Math.max(0,inside**2-(height/2)**2))
  // Widen a single D only as much as needed, in whole % of the shell
  // radius. For an over-height request, centre the width for a height test.
  const needed=Math.min(width/2,Math.max(-skin,width-halfSpan))+skin
  const autoOffset=Math.min(65,Math.max(0,Math.ceil(needed/p*100-1e-9)))
  const extension=offset??autoOffset
  const f=lanes===1?-p*extension/100:gap/2
  const h=Math.sqrt(p*p-f*f)
  const area=p*p*Math.acos(f/p)-f*h
  const blocked=lanes*area/(Math.PI*r*r)
  // A rectangle must clear the inner arc at all four corners AND the
  // inside of the flat. The best position is as near x=0 as permitted.
  const boxX=Math.max(f+skin,-width/2)
  const available=Math.max(0,halfSpan-Math.max(f+skin,-halfSpan))
  const maxHeight=2*Math.sqrt(Math.max(0,inside**2-(boxX+width)**2))
  const fits=available+1e-9>=width
  const accommodatesSeat=width>=seatMockup.width&&height>=seatMockup.top-seatMockup.bottom
  const contactAngle=Math.acos(Math.max(0,f+.09)/p)
  const sides=lanes===1?[-1]:[-1,1]
  const contacts=sides.map(side=>[-contactAngle,0,contactAngle].map(angle=>{
    const nx=side*Math.cos(angle),ny=Math.sin(angle)
    return {nx,ny,inner:[p*nx,p*ny],outer:[r*nx,r*ny]}
  }))
  return {cut,gap,mount,width,height,lanes,r,p,f,h,outer:liningDiameter(cut)/2,skin,area,blocked,available,fits,accommodatesSeat,contactAngle,contacts,boxX,extension,maxHeight}
}

// Independent reversible cars. The second starts at the other end, offset
// half a cycle. No lane changes. A possible transfer splits the same trip.
export function hop(metres,{access=45,ready=false,lanes=2,transfer=false}={}){
  if(!Number.isFinite(metres)||metres<=0||!Number.isFinite(access)||access<0||![1,2].includes(lanes))
    throw RangeError('Check distance, lanes or station time')
  const legs=transfer?2:1,ride=trip(metres/legs,30).seconds*legs
  const dwell=20,cycle=2*(ride/legs+dwell),headway=cycle/lanes
  const wait=(legs-(ready?1:0))*headway/2
  const change=transfer?45:0,pod=access+wait+ride+change,walk=metres/1.25
  return {metres,walk,ride,cycle,headway,wait,access,change,pod,secondsSaved:walk-pod,seatsHour:3600/headway,legs}
}
export const schemes=[
 {name:'One line',lines:1,cadence:180,launchGap:30},
 {name:'Run two lines',lines:2,cadence:90,launchGap:30},
 {name:'Add launch sites',lines:2,cadence:90,launchGap:7}
]
