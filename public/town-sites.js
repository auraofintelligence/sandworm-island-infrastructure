// What stands at the concrete plant and the bus depot today, before anything new
// is added. Traced from the state's 2022 aerial photo, 10 cm a pixel. Heights come
// from the shadows in the same photo. Metres in the island frame of tunnel-plan.js:
// x east, z south. Turn a part on or off here and the 3D and the sums follow.
import {grounds} from './town-ground.js'
import {contains} from './yard-plans.js'

const {min,max,floor,hypot,cos,sin}=Math
export const photoYear=2022
// Roofs run A, B, C, D with A to B along a long side. `ridge` is a gable along
// that side. Otherwise the roof falls from the A-B side to the C-D side. `rise` is
// how far the top stands above the gutters. `doors` sit on a side: 0 is A to B.
export const sites={
 plant:{
  name:'Concrete plant',where:'Industry Court, Dunwich',address:'110B Dickson Way · Lot 137 SL11490',lotArea:2972,
  photo:'images/town/plant-2022.webp',centre:[1230,-1960],
  // Where the sun stood in the photo, so our shadows fall on top of the real ones.
  sun:{bearing:17,slope:1.3},
  lots:[
   {name:'Lot 137 · Plant',own:true,ring:[[1234.5,-1984.9],[1199.1,-1966.3],[1266.5,-1892.3],[1267.3,-1958],[1250.1,-1969.4]]},
   {name:'Lot 136 · Next door',ring:[[1211.4,-2029.4],[1164.2,-2004.6],[1199.1,-1966.3],[1234.5,-1984.9]]}],
  sheds:[
   {key:'truckshed',name:'Truck shed',roof:[[1243,-1925.2],[1258.1,-1934.8],[1263.3,-1927.5],[1248.3,-1917]],ridge:true,eaves:3.8,rise:1.3,wall:0xc9cdc8,doors:[[0,.12,4.2,3.4],[0,.42,4.2,3.4],[0,.72,4.2,3.4]]},
   {key:'workshop',name:'Small workshop',roof:[[1231.3,-1937.3],[1226.7,-1942.7],[1222.8,-1939.6],[1227.4,-1934.2]],eaves:2.7,rise:.35,wall:0xb9bdb5,doors:[[0,.15,1.6,2.1],[0,.6,2,1]],
    awnings:[[[1222.6,-1937.9],[1224.4,-1936.3],[1223.3,-1935.2],[1221.6,-1936.9]],[[1227.9,-1933.8],[1230.6,-1936.8],[1231.7,-1935.8],[1229,-1932.8]]]},
   {key:'nextdoor',name:'Shed next door · Lot 136',next:true,roof:[[1194.5,-1978.3],[1216.1,-1989.6],[1220.1,-1981],[1198.6,-1969.7]],ridge:true,eaves:4.2,rise:1.3,wall:0xd9dcd6,doors:[[2,.1,4,3.4],[2,.4,4,3.4],[2,.7,4,3.4]]},
   {next:true,roof:[[1198.6,-1969.7],[1205.3,-1973.2],[1206.8,-1970.1],[1200.1,-1966.4]],eaves:2.8,rise:.7,wall:0xc7cbc6},
   {next:true,roof:[[1216.6,-1988.2],[1223.4,-1991.3],[1225.4,-1986.8],[1218.7,-1983.7]],eaves:2.9,rise:.35,wall:0xb4b9b6},
   {next:true,roof:[[1220.3,-1983.4],[1225.4,-1986.7],[1228.7,-1982.1],[1222.9,-1978.5]],eaves:2.7,rise:.35,wall:0xb4b9b6},
   {next:true,roof:[[1212.1,-1990.5],[1215.2,-1991.9],[1216.1,-1989.7],[1213.1,-1988.5]],eaves:2.4,rise:.2,wall:0xb4b9b6}],
  // The batching tower and what feeds it.
  tower:{at:[1223.1,-1966.6],radius:1.45,top:19,cone:7.6,legs:5.2,deck:12.9},
  hopper:{at:[1214,-1964.7],size:[4,3],turn:-.42,top:3,low:1},
  conveyor:{from:[1215.6,-1966.1,1.1],to:[1222.2,-1968.3,6.6]},
  // Low concrete walls: from, to, height.
  walls:[
   [[1216.9,-1965],[1219.2,-1960.9],1.7],[[1220.1,-1966.8],[1223.3,-1962.1],1.7],[[1216.9,-1965],[1220.1,-1966.8],1.7],
   [[1233.7,-1958.8],[1235.9,-1948.7],2],[[1238,-1960.9],[1240.4,-1950],2],[[1242.8,-1959.8],[1245.1,-1951.2],2],[[1246.8,-1965.5],[1251.3,-1952.3],2],[[1235.9,-1948.7],[1251.3,-1952.3],2]],
  // Heaps wear the photo, so each one keeps its real colour. Corners run front
  // left, front right, back right, back left, seen from the open side.
  bays:[
   {name:'Yellow sand',ring:[[1234,-1960.5],[1237.8,-1961.6],[1240.2,-1950.3],[1236.1,-1949.2]],high:1.8},
   {name:'Washed sand',ring:[[1238.2,-1961.8],[1242.6,-1961.8],[1244.8,-1951.5],[1240.6,-1950.4]],high:1.6},
   {name:'Gravel',ring:[[1243.2,-1961.6],[1247.6,-1963.6],[1251,-1952.6],[1245.3,-1951.6]],high:1.8}],
  heaps:[[1214,-1956.1,3.6,2.3],[1222.9,-1946.7,3.4,1.5],[1252.6,-1958.7,2.6,.8],[1253.4,-1951.9,2.8,1.1],[1285.6,-1942.6,4.6,1.8]],
  blocks:[[1245.3,-1947.2,.2],[1247.1,-1947.5,.2],[1249.1,-1948.2,.2],[1258.4,-1992.3,.7],[1260,-1993,.4],[1261.8,-1992,.9],[1263.3,-1993.2,.3],[1265.6,-1992.8,.5],[1267,-1992.6,.1]],
  // Machine parts lying next door: middle, size along x and z, height.
  scrap:[[1177,-2003.5,17,13,1.5],[1194,-2005.5,13,9,1.6],[1214.5,-2012.5,8.5,11,1.7],[1200.5,-1991,14,11,1.4],[1212.5,-1995,7,7,1.2],[1206.5,-2024.5,8,9,1.8]],
  pit:{at:[1279,-1936.8],size:[9,5.5]},
  poles:[[1236.9,-1984.5,12.4],[1212,-2031,12.4],[1184,-2086,12.4]],
  // Trucks and machines parked in the photo: kind, x, z, the way the front points, colour.
  parked:[
   ['agitator',1241.8,-1931.5,-2.13,0xf1f1ec],['agitator',1245.3,-1932.7,-2.1,0xf2cf4a],['agitator',1247.9,-1935.2,-2.1,0xf2cf4a],
   ['loader',1235.4,-1921.6,1.74,0xc9a35a],['backhoe',1253.4,-1936.4,-2.3,0xe6b52e],['ute',1240,-1917.3,-2.6,0xe6e8e6]],
  roads:{court:[[1190,-2090],[1195.5,-2080],[1202,-2068],[1208,-2056],[1214.5,-2044],[1220.5,-2032],[1226.5,-2020],[1232.5,-2008],[1237,-1998],[1240.4,-1988.5]]},
  labels:[['Industry Court',1224.5,-2024],['Dickson Way',1188,-2087.5]]
 },
 bus:{
  name:'Bus depot',where:'East Coast Road, Dunwich',address:'92 to 94 East Coast Road · Lot 99 SP128334',lotArea:3890,
  photo:'images/town/bus-2022.webp',centre:[818,-1838],
  sun:{bearing:27.7,slope:1.2},
  lots:[{name:'Lot 99 · Bus depot',own:true,ring:[[780,-1805.7],[817.1,-1788.1],[862.4,-1840],[833.5,-1880.3],[805.6,-1860.1],[804.6,-1857.9],[810.1,-1854.3],[797.9,-1834.8],[794.7,-1836.9]]}],
  sheds:[
   {key:'workshop',name:'Workshop',roof:[[822.7,-1861.5],[835.4,-1852.3],[829.7,-1844.7],[817,-1854]],ridge:true,eaves:4.4,rise:1.3,wall:0x8d8f88,doors:[[2,.08,4.2,3.8],[2,.38,4.2,3.8],[2,.68,4.2,3.8]]},
   {roof:[[835.4,-1852.3],[842.3,-1847.3],[836.9,-1839],[829.7,-1844.7]],ridge:true,eaves:4.4,rise:1.3,wall:0xb9beb9,doors:[[2,.25,4.2,3.8]]},
   {roof:[[826.9,-1867.1],[836.7,-1860],[833.1,-1854.4],[822.9,-1861.7]],eaves:3.2,rise:.5,wall:0xa9a294},
   {key:'rooms',name:'Back rooms',roof:[[830.6,-1871.7],[840.4,-1865.8],[837,-1859.7],[827.3,-1867.1]],ridge:true,eaves:2.9,rise:.8,wall:0xdfe3df,doors:[[0,.2,1,2.1],[0,.5,1.8,1],[0,.78,1.8,1]]},
   {roof:[[836.7,-1859.2],[840,-1856.3],[837.5,-1851],[833.3,-1854.4]],eaves:2.7,rise:.2,wall:0xb9c6cc},
   {key:'store',name:'Site shed',roof:[[828.3,-1810.3],[836,-1817.7],[838.7,-1815.3],[830.7,-1808.1]],ridge:true,eaves:2.7,rise:.6,wall:0xc2c8c8,doors:[[0,.3,1,2.1],[0,.6,1.8,1]]}],
  // Five buses stood in the yard: middle, the way the front points, length.
  buses:[[806.1,-1816.6,-1.82,12.8],[810.3,-1816.4,-1.76,13],[814.7,-1816.1,-1.76,14.2],[818,-1819.3,-1.78,14],[822.3,-1821.7,-1.9,10.9]],
  old:[[790.9,-1805.7,.52,10.2],[800.6,-1799.9,.55,10.2]],
  parked:[['caravan',816.3,-1867.7,-.87,0xf2f3f0],['ute',821.3,-1867.4,-.98,0xf4f5f3]],
  fence:[[828.3,-1877.7],[816.7,-1872.7],[812.3,-1866.7],[806.4,-1859.6]],fence2:[[801.4,-1853.4],[795,-1837],[781,-1808]],gate:[803.9,-1856.5],
  back:[[862.4,-1840],[838,-1812.6],[829.6,-1803],[817.1,-1788.1]],
  slab:{at:[840.3,-1823.2],tank:[839.4,-1823.4]},
  poles:[[822,-1830.2,8.5],[843.2,-1850.9,7.5],[870.5,-1853.5,11.5]],
  // Middle of East Coast Road, read from its painted line.
  road:[[731,-1770],[738,-1786],[746.5,-1804],[755,-1819],[764.5,-1837.2],[769,-1845],[778,-1858.5],[785,-1869],[793,-1879.5],[804,-1892.5],[815.5,-1904.5],[824,-1913],[840,-1925],[849,-1931.5]],
  labels:[['East Coast Road',800,-1888.5]]
 }
}
export const keys=Object.keys(sites)

const bytes=text=>Uint8Array.from(atob(text),c=>c.charCodeAt(0)),open={}
export function ground(key){
 if(open[key])return open[key]
 const g=grounds[key],h=new DataView(bytes(g.heights).buffer),t=new DataView(bytes(g.trees).buffer)
 const at=(i,j)=>h.getUint16((min(g.rows-1,max(0,j))*g.cols+min(g.cols-1,max(0,i)))*2,true)/100
 // Bare ground above sea level.
 const height=(x,z)=>{
  const u=min(g.cols-1.001,max(0,(x-g.west)/g.step)),v=min(g.rows-1.001,max(0,(z-g.north)/g.step)),i=floor(u),j=floor(v),a=u-i,b=v-j
  return (at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b
 }
 const trees=Array.from({length:t.byteLength/4},(_,i)=>[g.west+t.getUint16(i*4,true)/10,g.north+t.getUint16(i*4+2,true)/10])
 return open[key]={...g,height,trees,east:g.west+g.width,south:g.north+g.depth}
}
export const middle=ring=>[0,1].map(d=>ring.reduce((n,p)=>n+p[d],0)/ring.length)
const box=([x,z],long,wide,turn)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+cos(turn)*a*long/2-sin(turn)*b*wide/2,z+sin(turn)*a*long/2+cos(turn)*b*wide/2])
// Everything that takes up room inside the lot, as outlines.
export function footprints(key){
 const s=sites[key],out=s.sheds.map(b=>b.roof)
 if(s.tower)out.push(box([1219.5,-1966],14,8,-.42),...s.bays.map(b=>b.ring),box(s.pit.at,...s.pit.size,0),...s.heaps.map(([x,z,r])=>box([x,z],r*1.8,r*1.8,0)))
 for(const [x,z,a,l] of s.old||[])out.push(box([x,z],l,2.6,a))
 if(s.slab)out.push(box(s.slab.at,9,5,-.83))
 return out
}
const edgeGap=([x,z],ring)=>{let m=1e9;ring.forEach((a,i)=>{const b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],t=max(0,min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));m=min(m,hypot(x-a[0]-t*dx,z-a[1]-t*dz))});return m}
// How the lot is used today, counted every half metre. Vehicles can move, so they
// do not count. `circle` is the widest clear circle: no roof, wall, heap or tree in it.
const used={}
export function openGround(key){
 if(used[key])return used[key]
 const {ring}=sites[key].lots[0],solid=footprints(key),{height,trees}=ground(key),near=trees.filter(p=>contains(ring,p)||edgeGap(p,ring)<8),xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1])
 let all=0,free=0,bush=0,low=1e9,high=-1e9,circle={across:0}
 for(let x=min(...xs)+.25;x<max(...xs);x+=.5)for(let z=min(...zs)+.25;z<max(...zs);z+=.5){
  const p=[x,z];if(!contains(ring,p))continue
  all+=.25;const h=height(x,z);low=min(low,h);high=max(high,h);if(solid.some(r=>contains(r,p)))continue
  const tree=near.reduce((m,q)=>min(m,hypot(x-q[0],z-q[1])),1e9);if(tree<3.5){bush+=.25;continue}
  free+=.25
  let room=min(tree-2,edgeGap(p,ring));if(room*2<=circle.across)continue
  for(const r of solid)room=min(room,edgeGap(p,r));if(room*2>circle.across)circle={across:room*2,at:p}
 }
 return used[key]={lot:all,open:free,bush,built:all-free-bush,low,high,circle}
}
