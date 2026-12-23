// The three Amity coast stations, read from the Queensland aerial photo.
// Metres from each of Luke's pins: x east, z south. Heights are metres from
// mean sea level. Outlines were traced by eye from the photo, so treat every
// edge as good to a couple of metres. The seabed is a guess: only the 20 m
// channel depth comes from the council's 2019 plan. Survey before any design.
import {pins,armLabels} from './amity-network.js'
import {layouts} from './amity-layout.js'
import {local} from './tunnel-plan.js'
import {groundAt,reliefOrigins} from './amity-relief.js'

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
  roofs:[[[9,-112],[26,-109],[20,-90],[6,-95]],[[78,-117],[90,-117],[92,-107],[102,-104],[100,-97],[94,-98],[92,-90],[83,-93],[83,-99],[76,-101]],[[104,-49],[120,-43],[117,-34],[101,-40]],[[98,-20],[111,-18],[108,-3],[96,-6]]],
  relief:'reserve',bare:[[-42,-21],[1,-21],[1,22],[-42,22]]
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
  water:0x6f877a,near:photo('point-near',28,-52,190),far:photo('point-far',-70,0,363.6364),
  shore:[
   ['beach',[[123,-93],[100,-104],[80,-109],[67.6,-114],[56.5,-119],[43.8,-123.5],[34,-130],[20,-133],[0,-136],[-20,-138],[-40,-138],[-80,-137],[-120,-138],[-140,-136],[-155,-132],[-163,-125],[-165,-100],[-168,-88],[-178,-76],[-186,-60],[-192,-45],[-197,-30],[-203,-12],[-208,0],[-214,15],[-220,30],[-228,50],[-238,62],[-254,72]]]
  ],
  land:[[-254,190],[123,190]],
  drop:[[160,-190],[80,-215],[-40,-225],[-150,-215],[-240,-150],[-262,-40],[-275,40]],
  bush:[[123,-14],[100,-24],[82,-20],[64,-22],[44,-30],[22,-30],[3,-39],[-16,-44],[-34,-41],[-50,-32],[-67,-29],[-80,-20],[-96,-12],[-108,2],[-122,12],[-140,22],[-160,38],[-184,58],[-210,80],[-240,96]],
  floor:1.75,bare:[[-172,27],[-152,-6],[-131,-36],[-143,-60],[-122,-90],[-95,-98],[-58,-97],[-74,-60],[-94,-35],[-113,-8],[-134,13]],
  roofs:[[[-132,76],[-112,76],[-112,95],[-122,95],[-122,91],[-131,91]],[[-101,61],[-89,64],[-93,79],[-105,77]],[[-104,79],[-93,81],[-96,92],[-106,90]],[[-194,84],[-184,84],[-183,92],[-192,92]]],
  drift:[[51,-109],[36,-117],[8,-127],[-40,-128],[-100,-128],[-148,-124],[-166,-104],[-182,-68],[-200,-18],[-222,34]]
 }
}
export const siteNames=armLabels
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
const lines=new Map()
function outline(key){
 if(lines.has(key))return lines.get(key)
 const site=coastSites[key],shore=site.shore.flatMap(([,p],i)=>i?p.slice(1):p)
 // The ledge is the shallow water between the shore and the drop.
 const made={shore,ring:[...shore,...site.land],ledge:[...shore,...site.drop.slice().reverse()],bush:site.bush?[...site.bush,...site.land]:null}
 lines.set(key,made);return made
}
export const shoreLine=key=>outline(key).shore
export const isLand=(key,x,z)=>within(outline(key).ring,x,z)
function edgeAt(key,x,z){
 let best={d:Infinity}
 for(const [kind,path] of coastSites[key].shore){const q=nearestOn(path,x,z);if(q.d<best.d)best={...q,kind}}
 return best
}
export const shoreAt=edgeAt
const reliefShift=local(pins.reef).map((v,i)=>v-local(reliefOrigins.reserve)[i])
function lidar(x,z){
 const s=5,u=(x+reliefShift[0])/s-.5,v=(z+reliefShift[1])/s-.5,i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j
 const h=[[0,0],[1,0],[0,1],[1,1]].map(([a,b])=>groundAt('reserve',(i+a+.5)*s,(j+b+.5)*s)),known=h.filter(n=>n!==null&&n>.4)
 if(!known.length)return null
 const mean=known.reduce((a,b)=>a+b)/known.length,[a,b,c,d]=h.map(n=>n===null||n<.4?mean:n)
 return (a*(1-f)+b*f)*(1-g)+(c*(1-f)+d*f)*g
}
const steps={rock:.75,wall:3,ramp:.13,beach:.085}
export function seabed(key,x,z){
 const shore=edgeAt(key,x,z),drop=nearestOn(coastSites[key].drop,x,z),surf=key==='point',deep=surf?3.4:5
 if(within(outline(key).ledge,x,z))return -.12-(deep-.12)*(shore.d/(shore.d+drop.d||1))**.85
 return -deep-(channelDepth-deep)*(1-exp(-drop.d/(surf?70:20)))
}
export const inBush=(key,x,z)=>!!outline(key).bush&&within(outline(key).bush,x,z)
export function groundHeight(key,x,z){
 if(!isLand(key,x,z))return seabed(key,x,z)
 const {d,kind}=edgeAt(key,x,z),site=coastSites[key],rise=steps[kind]
 if(site.relief){
  // The laser survey thins out over the rock groyne, so keep it low and level.
  const point=within(site.bare,x,z),h=min(lidar(x,z)??(point?1.3:kind==='rock'?3.2:2.2),point?1.75:9)
  return min(h,.05+d*(kind==='beach'?.12:rise))
 }
 // An open beach, a worn step at the tree line, then the forest floor.
 const {floor}=site,beach=floor-.95,roll=.12*sin(x*.21)*cos(z*.17)
 if(inBush(key,x,z))return beach+(floor-beach)*min(1,nearestOn(site.bush,x,z).d/1.7)+roll
 return kind==='rock'?min(floor,.05+d*rise):.05+(beach-.05)*(1-exp(-d/13))+roll*min(1,d/20)
}
// Straight tunnel heading, in plan radians, as it arrives at a station.
export function arrival(key,yard='claytons',end=[0,0]){
 const [x,z]=local(layouts[yard].centre),[a,b]=local(pins[key])
 const angle=atan2(b+end[1]-z,a+end[0]-x)
 return {angle,length:hypot(b+end[1]-z,a+end[0]-x),bearing:(angle*180/PI+450)%360}
}
// Distance from a point to the live tree line and to the water in the photo.
export const setback=(key,x=0,z=0)=>({
 bush:coastSites[key].bush?nearestOn(coastSites[key].bush,x,z).d:null,
 water:edgeAt(key,x,z).d
})
