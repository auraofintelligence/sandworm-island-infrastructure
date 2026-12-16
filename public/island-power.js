import {gravityStorage} from './mallon-allocation.js'
import {example,bays} from './gravity-dispatch.js'

// ABS QuickStats 2021, occupied private dwellings. Counts are island proxies.
export const islands=[
 {id:'russell',name:'Russell',homes:1760,code:'SAL32497'},
 {id:'macleay',name:'Macleay',homes:1565,code:'SAL31731'},
 {id:'lamb',name:'Lamb',homes:268,code:'SAL31626'},
 {id:'karragarra',name:'Karragarra',homes:118,code:'SAL31490'}
]
const total=values=>values.reduce((a,b)=>a+b,0)
export const areas=[
 {id:'smbi',name:'SMBI · four islands',homes:total(islands.map(a=>a.homes))},
 ...islands,
 {id:'straddie',name:'Straddie · three towns',homes:2200*.9,share:55}
]
// AER F2026L00643, sections 5 and 6(c), Energex. Converted to tenths of Wh per
// half-hour from midnight AEST. Normalise the two rounded series separately.
const normalise=series=>series.map(n=>n/total(series))
const homes=normalise([1860,1749,1666,1599,1550,1512,1489,1478,1497,1538,1632,1756,1967,2211,2446,2561,2622,2642,2682,2708,2729,2753,2781,2830,2875,2918,2966,2995,3026,3051,3107,3197,3286,3426,3633,3872,3991,3974,3851,3687,3498,3306,3099,2865,2614,2378,2167,1991])
const business=normalise([3540,3485,3447,3413,3388,3373,3379,3395,3454,3568,3818,4133,4657,5137,5758,6351,6982,7468,7844,8062,8277,8437,8550,8592,8595,8560,8518,8419,8242,7996,7698,7387,6983,6601,6126,5800,5548,5405,5255,5088,4888,4668,4401,4173,3973,3820,3706,3616])

export const base={area:'smbi',scale:100,share:80,headroom:20,depth:30,length:5,clearance:3,motor:example.motor,generator:example.generator}
export function estimate(options={}){
 const {area,scale,headroom,depth,length,clearance,motor,generator}={...base,...options}
 const site=areas.find(a=>a.id===area)
 if(!site)throw new RangeError('Unknown area')
 const share=options.share??site.share??base.share
 for(const [name,n] of Object.entries({scale,share,depth,length,clearance,motor,generator,headroom})){
   if(!Number.isFinite(n)||n<0||(!n&&name!=='headroom')||
    (['share','motor','generator'].includes(name)&&n>100))throw new RangeError(name)
 }
 const residential=site.homes*4.6/365*scale/100 // MWh/day
 const daily=residential*100/share
 const mw=homes.map((f,i)=>2*(residential*f+(daily-residential)*business[i]))
 const pm=mw.slice(36).concat(mw.slice(0,12))
 const night=total(pm)/2
 const target=night*(1+headroom/100)
 const stored=target/(generator/100)
 const efficiency=motor*generator/10000
 const unit=(tonnes,lift)=>{
   const kWh=gravityStorage(tonnes,lift)*generator/100
   return {tonnes,lift,kWh,count:kWh>0?Math.ceil(target*1000/kWh):null}
 }
 const travel=Math.max(0,depth-length-clearance)
 const bank=unit(example.tonnes,travel)
 bank.shafts=bank.count===null?null:bays*bank.count
 // 1.2 m diameter of sand inside a nominal 1.5 m lined bore.
 const small=unit(Math.PI*.6**2*length*1.6,travel)
 return {site,share,daily,mw,night,mean:night/12,peak:Math.max(...pm),target,stored,
   recharge:night/efficiency,full:target/efficiency,efficiency,bank,small}
}
