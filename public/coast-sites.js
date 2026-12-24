// The three Amity coast stations, read from the Queensland aerial photo.
// Metres from each of Luke's pins: x east, z south. Heights are metres from
// mean sea level. Outlines were traced by eye from the photo, so treat every
// edge as good to a couple of metres. The seabed is a guess: only the 20 m
// channel depth comes from the council's 2019 plan. Survey before any design.
// The boat ramp is the exception: its ground, seabed and rocks are surveyed.
// Every function here takes a station's key, or a site made elsewhere, like the
// pumps along the shore line in shore-pump.js.
import {pins,armLabels} from './amity-network.js'
import {layouts} from './amity-layout.js'
import {local} from './tunnel-plan.js'
import {survey,underRamp,mapped} from './ramp-site.js'

const {hypot,max,min,exp,atan2,PI,cos,sin}=Math
// Tides at Amity in metres to AHD, council plan page 43.
export const tides={highest:1.22,high:.76,mean:.07,low:-.72,lowest:-1.02}
export const channelDepth=20
export const photoCredit='Aerial © State of Queensland · Planet Labs'
const folder='images/coast-works/',aspect=990/1200
const photo=(file,x,z,width)=>({file:folder+file+'.jpg',x,z,width,height:width*aspect,west:x-width/2,north:z-width*aspect/2})
// `shore` follows the water's edge in the photo in runs of rock or beach.
// `land` closes the outline around the dry side. `drop` is where the bed
// falls away. `bush` is the live tree line. `water` is the sea at the photo's edge.
export const coastSites={
 reef:{
  // Laser survey heights from ramp-site.js. `fine` is the part drawn every metre.
  survey,sink:underRamp,quiet:mapped,fine:[-37,-18,9,34,1],
  water:0x212e2e,near:photo('reef-near',-10,2,121.2121),far:photo('reef-far',-20,2,303.0303),
  shore:[
   ['rock',[[-9,-123],[-8,-100],[-7.5,-80],[-7,-60],[-6.5,-45],[-7,-30],[-6,-20],[-7,-14],[-14,-12.5],[-19,-14.5],[-26,-14],[-24.5,-8],[-31,-2.5],[-28.5,2],[-31,6],[-35,9],[-36,15],[-33,17.5],[-25,18.6],[-22,18.3]]],
   ['wall',[[-22,18.3],[-14,17],[-8,17.6],[-7,19.6]]],
   ['ramp',[[-7,19.6],[-8,24],[-6,29]]],
   ['beach',[[-6,29],[0,29],[8,28.5],[16,26.5],[17.5,32],[18.5,40],[18.5,50],[19,60],[17,70],[14,78]]],
   ['rock',[[14,78],[3,79],[4,84],[16,87],[17,95],[14,105],[12,115],[11,127]]]
  ],
  land:[[132,127],[132,-123]],
  drop:[[-22,-130],[-24,-80],[-27,-50],[-30,-20],[-36,-6],[-38.5,8],[-37.5,20],[-38,45],[-42,60],[-50,90],[-52,130]],
  roofs:[[[9,-112],[26,-109],[20,-90],[6,-95]],[[78,-117],[90,-117],[92,-107],[102,-104],[100,-97],[94,-98],[92,-90],[83,-93],[83,-99],[76,-101]],[[104,-49],[120,-43],[117,-34],[101,-40]],[[98,-20],[111,-18],[108,-3],[96,-6]]]
 },
 toompany:{
  water:0x232b2b,near:photo('toompany-near',-34,8,151.5152),far:photo('toompany-far',-60,0,339.3939),
  shore:[
   ['beach',[[110,-101],[100,-97],[80,-89],[60,-79],[40,-69],[20,-58],[0,-48],[-10,-44],[-20,-38],[-30,-33],[-40,-25],[-50,-17],[-55,-5],[-60,3],[-63,10],[-66,20],[-64,28],[-63,36],[-65,44],[-66,51]]],
   ['rock',[[-66,51],[-72,53],[-80,53.5],[-90,53],[-100,51],[-108,49],[-116,49.5],[-122,52],[-128,58],[-135,66],[-141,76],[-146,86],[-153,98],[-162,108],[-170,118],[-178,130],[-184,140]]]
  ],
  land:[[110,140]],
  drop:[[60,-150],[10,-120],[-25,-85],[-50,-58],[-70,-34],[-90,-8],[-84,5],[-79,20],[-77,36],[-80,47],[-92,50],[-108,46],[-122,48],[-131,57],[-146,80],[-168,108],[-190,145]],
  bush:[[110,-66],[95,-68],[80,-66],[65,-61],[52,-53],[40,-45],[30,-38],[18,-33],[10,-27],[0,-21],[-8,-17],[-17,-11],[-25,-4],[-30,6],[-37,14],[-43,24],[-46,31],[-44,40]],
  roofs:[[[-102,79],[-81,91],[-91,102],[-109,90]],[[-110,98],[-101,106],[-107,115],[-119,109]],[[-94,105],[-84,113],[-92,122],[-103,115]],[[-127,112],[-112,117],[-116,127],[-131,121]],[[-142,120],[-116,131],[-119,137],[-143,128]]],
  floor:2.5,
  // Sand works its way along the beach from the point to the end of the wall.
  drift:[[-15,-38.5],[-28,-32],[-42,-20],[-55,-3],[-62.5,14],[-64.5,32],[-66.5,46]]
 },
 point:{
  // The pin stays where Luke put it. The pipe runs west from it, across the
  // sand to the sheltered side of the point, as he drew it on 24 December 2026.
  water:0x5f7f72,near:photo('point-near',-98,-14,250),far:photo('point-far',-140,10,460),
  shore:[
   ['beach',[[123,-93],[100,-104],[80,-109],[67.6,-114],[56.5,-119],[43.8,-123.5],[34,-130],[20,-133],[0,-136],[-20,-138],[-40,-138],[-80,-137],[-120,-138],[-140,-136],[-155,-132],[-163,-125],[-165,-100],[-168,-88],[-178,-76],[-186,-60],[-192,-45],[-197,-30],[-203,-12],[-208,0],[-214,15],[-220,30],[-226,50],[-235.5,67.4],[-250.5,80.4],[-270.5,95.4],[-290.5,105.4],[-310.5,112.4],[-330.5,118.4],[-350.5,125.4],[-370.5,136.4],[-382,142]]]
  ],
  land:[[-382,250],[123,250]],
  drop:[[160,-190],[80,-215],[-40,-225],[-150,-215],[-240,-150],[-255,-95],[-262,-40],[-272,0],[-288,34],[-320,60],[-395,92],[-450,112]],
  bush:[[123,-14],[100,-24],[82,-20],[64,-22],[44,-30],[22,-30],[3,-39],[-16,-44],[-34,-41],[-50,-32],[-67,-29],[-80,-20],[-96,-12],[-108,2],[-122,12],[-140,22],[-152,33.4],[-170.5,48.4],[-190.5,68.4],[-210.5,81.4],[-230.5,93.4],[-250.5,106.4],[-270.5,118.4],[-285.5,128.4],[-300.5,142.4],[-325.5,145.4],[-350.5,148.4],[-370.5,153.4],[-382,155]],
  floor:1.75,
  roofs:[[[-129,75.4],[-112,76.4],[-112.5,94.4],[-121,94.4],[-122.5,89.4],[-129,88.9]],[[-99.5,62.4],[-88.5,64.4],[-91,78.9],[-103,77.4]],[[-103,78.9],[-92.5,80.4],[-93,92.4],[-104,89.9]],[[-192.5,83.4],[-181.5,84.4],[-181.5,92.4],[-190.5,92.4]],[[-275.5,147.9],[-259.5,149.4],[-260.5,171.9],[-274,169.9]],[[-291.5,156.4],[-277.5,157.4],[-278,170.4],[-292.5,169.4]],[[-320.5,153.9],[-307,150.9],[-304.5,162.4],[-319.5,164.9]],[[-365.5,146.4],[-361.5,142.9],[-349.5,156.9],[-354,161.9],[-360.5,153.4]]],
  // Waves and the incoming tide carry sand down this side, towards the houses.
  drift:[[-194,-23],[-199,-8],[-204,6],[-211,24],[-218,42],[-228,58],[-243,72],[-262,85],[-285,96],[-310,106],[-335,114],[-356,122]]
 }
}
export const siteNames=armLabels
export const siteOf=key=>typeof key==='string'?coastSites[key]:key
for(const [key,site] of Object.entries(coastSites)){site.key=key;site.pin=pins[key];site.name=armLabels[key]}

// --- Simple plan geometry ---------------------------------------------------
export function nearestOn(path,x,z){
 let best={d:Infinity,x:0,z:0,s:0},s=0
 for(let i=1;i<path.length;i++){
  const [a,b]=path[i-1],[c,d]=path[i],l=(c-a)**2+(d-b)**2,t=l?max(0,min(1,((x-a)*(c-a)+(z-b)*(d-b))/l)):0
  const px=a+(c-a)*t,pz=b+(d-b)*t,q=hypot(x-px,z-pz)
  if(q<best.d)best={d:q,x:px,z:pz,s:s+Math.sqrt(l)*t}
  s+=Math.sqrt(l)
 }
 return best
}
export function within(ring,x,z){
 let yes=false
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [a,b]=ring[i],[c,d]=ring[j]
  if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)yes=!yes
 }
 return yes
}
const lines=new WeakMap()
function outline(key){
 const site=siteOf(key);if(lines.has(site))return lines.get(site)
 const shore=site.shore.flatMap(([,p],i)=>i?p.slice(1):p)
 // The ledge is the shallow water between the shore and the drop.
 const made={shore,ring:[...shore,...site.land],ledge:[...shore,...(site.drop||[]).slice().reverse()],bush:site.bush?[...site.bush,...site.land]:null}
 lines.set(site,made);return made
}
export const shoreLine=key=>outline(key).shore
// A surveyed site uses its survey for every height. The traced lines only say what
// kind of edge it is.
export const isLand=(key,x,z)=>siteOf(key).survey?siteOf(key).survey(x,z)>.05:within(outline(key).ring,x,z)
function edgeAt(key,x,z){
 let best={d:Infinity}
 for(const [kind,path] of siteOf(key).shore){const q=nearestOn(path,x,z);if(q.d<best.d)best={...q,kind}}
 return best
}
export const shoreAt=edgeAt
export function seabed(key,x,z){
 const {survey}=siteOf(key);if(survey)return min(survey(x,z),-.05)
 const shore=edgeAt(key,x,z),drop=nearestOn(siteOf(key).drop,x,z),surf=key==='point',deep=surf?3.4:5
 if(within(outline(key).ledge,x,z))return -.12-(deep-.12)*(shore.d/(shore.d+drop.d||1))**.85
 return -deep-(channelDepth-deep)*(1-exp(-drop.d/(surf?70:20)))
}
export const inBush=(key,x,z)=>!!outline(key).bush&&within(outline(key).bush,x,z)
export function groundHeight(key,x,z){
 const site=siteOf(key);if(site.survey)return site.survey(x,z)
 if(!isLand(key,x,z))return seabed(key,x,z)
 // An open beach, a worn step at the tree line, then the forest floor.
 const {d,kind}=edgeAt(key,x,z),{floor}=site,beach=floor-.95,roll=.12*sin(x*.21)*cos(z*.17)
 if(inBush(key,x,z))return beach+(floor-beach)*min(1,nearestOn(site.bush,x,z).d/1.7)+roll
 return kind==='rock'?min(floor,.05+d*.75):.05+(beach-.05)*(1-exp(-d/13))+roll*min(1,d/20)
}
// Straight tunnel heading, in plan radians, as it arrives at a station.
export function arrival(key,yard='claytons',end=[0,0]){
 const [x,z]=local(layouts[yard].centre),[a,b]=local(pins[key])
 const angle=atan2(b+end[1]-z,a+end[0]-x)
 return {angle,length:hypot(b+end[1]-z,a+end[0]-x),bearing:(angle*180/PI+450)%360}
}
// Distance from a point to the live tree line and to the water in the photo.
export const setback=(key,x=0,z=0)=>({
 bush:siteOf(key).bush?nearestOn(siteOf(key).bush,x,z).d:null,
 water:edgeAt(key,x,z).d
})
