// How much sand a tunnel gives, uses and can carry, for any machine from 1.5 to
// 4.5 m. One size is shared by every Amity view, so a change in one place shows
// in all of them. Every figure is a first estimate to test, not a design.
import {comparison,linerOrder} from './mallon-production.js'
import {lostEachYear} from './sand-pump.js'
import {cut,bore} from './amity-size.js'

const {PI,max,min,round,sqrt}=Math
const full=comparison(),mix=linerOrder({metres:1200},full.width)
// The size is what the machine cuts. The wall behind it is a little narrower.
export const bores={min:1.5,max:cut,step:.1,start:cut}
export const cleanShare=.9,density=1.6
export const boreSize=size=>{const outer=size*bore/cut,inner=outer*full.inner/full.outer;return {cut:size,outer,inner,wall:(outer-inner)/2}}
// Cubic metres in the ground for one cubic metre of concrete.
export const sandInConcrete=(mix?.sandDose??1)/density
// Per metre of tunnel: sand dug, clean sand after washing, sand cast into the
// wall and what is left for the beach.
export function perMetre(size){
 const {outer,inner}=boreSize(size),dug=PI*size*size/4,concrete=PI*(outer*outer-inner*inner)/4,clean=dug*cleanShare,walls=concrete*sandInConcrete
 return {dug,clean,concrete,walls,left:clean-walls,washed:dug-clean}
}
export function budget(size,metres){
 const m=perMetre(size),of=k=>m[k]*metres
 return {size,metres,dug:of('dug'),walls:of('walls'),washed:of('washed'),left:of('left'),months:of('left')/lostEachYear*12}
}
// Every line on the island map together. A test keeps this in step with the map.
export const islandMetres=130500
// --- Carrying ------------------------------------------------------------------------
// The skip grows with the tunnel, the same shape as pumpPlan() draws it. A load
// goes in every five minutes while the tide runs out, about twelve hours a day.
export const every=5,hoursHauling=12,needEachDay=lostEachYear/365
export const skipLoad=size=>3.5*1.02*.72*.82*(boreSize(size).outer/2)**2
export const carriedEachDay=size=>skipLoad(size)*hoursHauling*60/every
// --- One size for every view --------------------------------------------------------------
const listeners=new Set()
let now=bores.start
export const boreNow=()=>now
export function setBore(value){
 const next=round(min(bores.max,max(bores.min,Number(value)||bores.start))*10)/10
 if(next===now)return now
 now=next;for(const f of listeners)f(now)
 return now
}
export const onBore=f=>{listeners.add(f);return ()=>listeners.delete(f)}
// A cross-section to scale: the wall, the road, a carrier with its load and a person.
export function boreSketch(size){
 const {inner,outer}=boreSize(size),k=outer/2,bed=-.49*k,road=-.784*k,w=1.02*k,h=.72*k,n=v=>v.toFixed(3),tall=1.72,edge=sqrt(max(0,(inner/2)**2-(.42*k)**2))
 return '<svg viewBox="-2.4 -2.4 6.2 4.8" role="img" aria-label="Cross-section of a '+size.toFixed(1)+' m tunnel beside a person, to scale">'+
  '<circle r="'+n(k)+'" fill="#b9c4c1"/><circle r="'+n(inner/2)+'" fill="#0c2530"/>'+
  '<path d="M'+n(-.42*k)+' '+n(-road)+'H'+n(.42*k)+'V'+n(edge)+'A'+n(inner/2)+' '+n(inner/2)+' 0 0 1 '+n(-.42*k)+' '+n(edge)+'Z" fill="#7e8b8a"/>'+
  '<rect x="'+n(-w/2)+'" y="'+n(-bed-h)+'" width="'+n(w)+'" height="'+n(h)+'" fill="#12858a"/><path d="M'+n(-w/2+.03*k)+' '+n(-bed-h)+'Q0 '+n(-bed-h-.42*k)+' '+n(w/2-.03*k)+' '+n(-bed-h)+'Z" fill="#e9cf98"/>'+
  '<circle cx="'+n(-.3*k)+'" cy="'+n(-road-.07*k)+'" r="'+n(.075*k)+'" fill="#ffb122"/><circle cx="'+n(.3*k)+'" cy="'+n(-road-.07*k)+'" r="'+n(.075*k)+'" fill="#ffb122"/>'+
  '<g transform="translate('+n(k+.85)+' '+n(k)+')" fill="#e9f7f4"><circle cy="'+n(-tall+.13)+'" r=".13"/><path d="M-.2 '+n(-tall+.32)+'Q0 '+n(-tall+.24)+' .2 '+n(-tall+.32)+'L.17 -.8H.12L.1 0H.01L0 -.75L-.01 0H-.1L-.12 -.8H-.17Z"/></g></svg>'
}
