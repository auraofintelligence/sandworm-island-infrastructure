// Amity through time: which map or photo shows each year, what it says and how
// good its shoreline is. The traced lines are in amity-history-data.js and
// history-3d.js draws them. Metres from the shore line's origin: x east, z south.
import {frame,coasts,counts,lots,later,streets,roads,roofs,sheets,relief,sketched,treeData} from './amity-history-data.js'

const {max,min,round,floor,hypot,abs}=Math
export {frame,coasts,counts,lots,later,streets,roads,roofs,relief,sketched}
const clamp=(x,a=0,b=1)=>max(a,min(b,x))
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
const box=[[frame.west,frame.north],[frame.west+frame.size,frame.north],[frame.west+frame.size,frame.north+frame.size],[frame.west,frame.north+frame.size]]
const art='images/amity-history/'
// The originals. `corners` run clockwise from the picture's top left, so a sheet
// drawn askew still lands on the right spot.
export const originals={
 plan:{name:'Town plan, 1953',file:art+'plan-1953.webp',width:2477,height:2385,corners:sheets.plan,credit:'Queensland State Archives, item ITM1380968'},
 map:{name:'Town map, 1980',file:art+'map-1980.webp',width:4096,height:2950,corners:sheets.map,credit:'© State of Queensland, CC BY 4.0'},
 ...Object.fromEntries([[1994,1024],[2002,1960],[2008,1960],[2015,1960],[2019,1960],[2022,1960]].map(([y,n])=>['p'+y,{name:'Aerial photo, '+y,file:art+'photo-'+y+'.webp',width:n,height:n,corners:box,photo:true,credit:'© State of Queensland, CC BY-NC'}])),
 satellite:{name:'Satellite, 16 December 2026',short:'Satellite',file:art+'satellite-2026.webp',width:920,height:920,corners:box,photo:true,credit:'Contains modified Copernicus Sentinel data 2026'}
}
const photo=(year,text,when)=>({year,sheet:'p'+year,text,when,line:'Traced from the photo, good to a few metres.'})
// Old shorelines worth keeping on show. All eleven at once is a tangle.
const marked=[1886,1936,1953,1979,1994,2022]
// One stop for each shoreline. `ground` is the photo the 3D land wears, if the
// original is too coarse for it. `known` says where the line was measured. The
// rest is drawn dashed, because it is only a guess between the years either side.
export const stops=[
 {year:1886,sheet:'plan',when:'Surveyed July 1886',known:(x,z)=>x<364&&z<798,
  text:'Surveyor Abbott marks high tide for the first town plan. Streets run right round the point, with lots down to the beach.',
  line:'Surveyed from Geera Street round the point to the jetty side. The south end is our guess.'},
 {year:1936,sheet:'plan',when:'Surveyed September 1936',known:(x,z)=>z>875,
  text:'Fifty years on, a surveyor maps the south end again. A visitor at about this time remembered only two houses in Amity.',
  line:'Only the south end was surveyed. North of the jetty is our guess, part way from 1886 to 1953.'},
 {year:1953,sheet:'plan',when:'Surveyed June 1953',known:x=>x<742,
  text:'The town is drawn again, with everything lost since 1886 in pink. Beside the old point it says 350 yards in 67 years.',
  line:'Surveyed all the way round.'},
 {year:1979,sheet:'map',when:'Air photos, 1979',known:(x,z)=>z>462,
  text:'Air photos show the west side for a new town map. The boat ramp is at the end of the road and the sea is closer again.',
  line:'The west side comes from air photos drawn on the 1980 map. The north side is our guess, between 1953 and 1994.'},
 photo(1994,'The oldest open photo we could line up. The north beach has grown back, and some of the lost lots are dry land again.','Photo, May to October 1994'),
 photo(2002,'The sea is taking the north beach back. The town keeps growing behind it.','Photo, February to March 2002'),
 photo(2008,'The water is back to about where it stood in 1953, and the beach by the old point is thin.','Photo, July 2008 to May 2009'),
 photo(2015,'Much the same as 2008. The town side holds behind its rocks while the north beach comes and goes.','Photo, May to July 2015'),
 photo(2019,'The north beach is thinner again and more of the first lots have gone.','Photo, June 2019'),
 photo(2022,'The latest open photo. A sand spit hooks round the end of the beach.','Photo, July to September 2022'),
 {year:2026,sheet:'satellite',ground:'p2022',when:'Satellite, November and December 2026',known:()=>true,
  text:'This summer. The spit has gone, trees are falling in, and more of old Amity is under water than on any map or photo here.',
  line:'Measured from satellite pictures, good to about 10 m. The rock wall and the south end are from the 2022 photo.'}
].map((s,i,all)=>({known:()=>true,mark:marked.includes(s.year),...s,i,at:i/(all.length-1),...counts[s.year]}))
export const years=stops.map(s=>s.year)
export const seconds=66
// The caption changes half way between two years.
export const steps=stops.map((s,i)=>[String(s.year),s.text,i?(stops[i-1].at+s.at)/2:0,i<stops.length-1?(s.at+stops[i+1].at)/2:1])
export const nearest=t=>round(clamp(t)*(stops.length-1))
export const timeOf=year=>stops[years.reduce((a,y,i)=>abs(y-year)<abs(years[a]-year)?i:a,0)].at
// Time t is 0 to 1. It rests on each year, then moves smoothly to the next.
export function historyPose(t){
 const s=clamp(t)*(stops.length-1),a=min(stops.length-2,floor(s)),f=smooth(.16,.84,s-a)
 return {a,b:a+1,f,now:a+f,step:nearest(t),year:round(stops[a].year+(stops[a+1].year-stops[a].year)*f)}
}

// --- Outlines -----------------------------------------------------------------------
const outer=700,south=frame.north+frame.size,east=frame.west+frame.size
const edge=([x,z])=>x<=frame.west||x>=east||z<=frame.north||z>=south
const push=([x,z])=>[x<=frame.west?x-outer:x>=east?x+outer:x,z<=frame.north?z-outer:z>=south?z+outer:z]
const pairs=flat=>Array.from({length:flat.length/2},(_,i)=>[flat[2*i],flat[2*i+1]])
// Where a coast meets the edge of the frame it carries straight on, so the edge
// itself never counts as a beach.
export const rings=year=>coasts[year].map(flat=>{
 const p=pairs(flat),n=p.length,out=[]
 p.forEach((q,i)=>{
  if(!edge(q)){out.push(q);return}
  if(!edge(p[(i+n-1)%n]))out.push(q)
  out.push(push(q))
  if(!edge(p[(i+1)%n]))out.push(q)
 })
 return out
})
// The shoreline itself: runs of points that are not on the frame's edge.
export function shoreOf(year){
 const runs=[]
 for(const flat of coasts[year]){
  const p=pairs(flat),n=p.length,start=p.findIndex((q,i)=>edge(p[(i+n-1)%n])&&!edge(q))
  if(start<0){runs.push([...p,p[0]]);continue}
  let run=[p[(start+n-1)%n]]
  for(let k=0;k<n;k++){const q=p[(start+k)%n];if(edge(q)){if(run.length>1)runs.push([...run,q]);run=[q]}else run.push(q)}
  if(run.length>1)runs.push(run)
 }
 return runs
}
// Signed distance to the water's edge at every point of a square grid. Land is
// above zero. Past `reach` metres it stays at the limit.
export function fieldOf(year,n,reach=150){
 const list=rings(year),step=frame.size/(n-1),out=new Float32Array(n*n).fill(reach*reach),cross=[]
 for(const ring of list)for(let k=0;k<ring.length;k++){
  const [ax,az]=ring[k],[bx,bz]=ring[(k+1)%ring.length],dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz||1
  if(max(ax,bx)<frame.west-reach||min(ax,bx)>east+reach||max(az,bz)<frame.north-reach||min(az,bz)>south+reach)continue
  if(ax<frame.west-reach&&bx<frame.west-reach)continue
  const i0=max(0,Math.ceil((min(ax,bx)-reach-frame.west)/step)),i1=min(n-1,floor((max(ax,bx)+reach-frame.west)/step)),j0=max(0,Math.ceil((min(az,bz)-reach-frame.north)/step)),j1=min(n-1,floor((max(az,bz)+reach-frame.north)/step))
  for(let j=j0;j<=j1;j++){const z=frame.north+j*step-az;for(let i=i0;i<=i1;i++){const x=frame.west+i*step-ax,t=clamp((x*dx+z*dz)/l),u=x-dx*t,v=z-dz*t,d=u*u+v*v,k=j*n+i;if(d<out[k])out[k]=d}}
 }
 for(let j=0;j<n;j++){
  // A hair off the row, so no corner sits exactly on it.
  const z=frame.north+j*step+.0131;cross.length=0
  for(const ring of list)for(let k=0;k<ring.length;k++){const [ax,az]=ring[k],[bx,bz]=ring[(k+1)%ring.length];if((az>z)!==(bz>z))cross.push(ax+(bx-ax)*(z-az)/(bz-az))}
  cross.sort((a,b)=>a-b)
  let c=0
  for(let i=0;i<n;i++){const x=frame.west+i*step+.0077;while(c<cross.length&&cross[c]<x)c++;const k=j*n+i;out[k]=(c%2?1:-1)*Math.sqrt(out[k])}
 }
 return out
}
export const inside=(list,x,z)=>{let yes=false;for(const ring of list)for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[c,d]=ring[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)yes=!yes}return yes}
export const isLand=(year,x,z)=>inside(rings(year),x,z)

// --- The ground ------------------------------------------------------------------------
const bytes=text=>Uint8Array.from(atob(text),c=>c.charCodeAt(0)),heights=bytes(relief.data)
export function survey(x,z){
 const u=clamp((x-frame.west)/relief.step,0,relief.cols-1.001),v=clamp((z-frame.north)/relief.step,0,relief.rows-1.001),i=floor(u),j=floor(v),f=u-i,g=v-j,h=(a,b)=>heights[(j+b)*relief.cols+i+a]*relief.top/255
 return (h(0,0)*(1-f)+h(1,0)*f)*(1-g)+(h(0,1)*(1-f)+h(1,1)*f)*g
}
// `d` is metres from the water's edge, `h` the ground behind the beach. Rainbow
// Channel runs hard against the west side, so the seabed drops further there.
export const channel=x=>smooth(-420,-900,x)
export function level(d,h,deep){
 if(d<=0)return -.06-(4.5+12*deep)*(1-Math.exp(d/(52-12*deep)))
 const sand=.04+1.5*(1-Math.exp(-d/13));return sand+(h-sand)*smooth(5,26,d)
}
export const trees=(()=>{const b=bytes(treeData),v=new DataView(b.buffer),out=[];for(let i=0;i<b.length;i+=4)out.push([v.getInt16(i,true),v.getInt16(i+2,true)]);return out})()

// --- What stood where --------------------------------------------------------------------
// `from` and `to` are places on the slider, counted in stops. `about` marks a spot
// that nobody has pinned down, so its label says so.
const link={
 plan:'https://www.redland.qld.gov.au/files/assets/public/v/2/roads-and-marine/marine-facilities-permits-and-licences/amity-point-semp/amity-point-semp-northern-reach/northern-reach-amity-point-coastal-processes-assessment.pdf#page=18',
 map:'https://apps.information.qld.gov.au/data/v2/HistoricalMaps/StaticMap/cadastral/cad-map-town-amity-1980/original',
 name:'https://qyac.net.au/wp-content/uploads/2023/08/MinjerribahBushfireFactsheetDIGITAL.pdf',
 guide:'https://assets.sealink.com.au/documents/stradbroke/2017-Straddie-Guide.pdf',
 tales:'https://peterlud.wordpress.com/2023/10/06/amity-tales/',
 parish1969:'https://apps.information.qld.gov.au/data/v2/HistoricalMaps/StaticMap/cadastral/cad-map-40chain-parish-stradbroke-1969/preview',parish1972:'https://apps.information.qld.gov.au/data/v2/HistoricalMaps/StaticMap/cadastral/cad-map-40chain-parish-stradbroke-1972/preview',
 today:'https://www.redlandscoasttoday.com.au/local-history-amity-point-shoreline-erosion/',
 dixon1840:'https://catalogue.nla.gov.au/catalog/6193538',dixon1842:'https://nla.gov.au/nla.obj-231411550',painting:'https://archival.sl.nsw.gov.au/Details/archive/110320921',
 satellite:'https://browser.dataspace.copernicus.eu/?zoom=15&lat=-27.395&lng=153.442&themeId=DEFAULT-THEME&datasetId=S2_L2A_CDAS&fromTime=2026-12-15T00%3A00%3A00.000Z&toTime=2026-12-15T23%3A59%3A59.999Z&layerId=1_TRUE_COLOR',
 photos:'https://spatial-img.information.qld.gov.au/arcgis/rest/services/TimeSeries/AerialOrtho_AllUsers/ImageServer/info/iteminfo'
}
export const sources=link
export const track={x:-1122,z:1085,long:150,wide:48,turn:-1.42}
export const jetties=[
 {key:'jetty1936',name:'Jetty, 1936',from:[-1218,1180],to:[-1252,1175],show:[.55,1.6]},
 {key:'jetty1953',name:'Jetty, 1953',from:[-1031,960],to:[-1062,938],show:[1.6,2.75]},
 {key:'jetty',name:'Today’s jetty',from:[-921,1091],to:[-995,1072],show:[3.4,99]}
]
export const ramp={from:[-938,1003],to:[-975,992],show:[2.7,99]}
export const places=[
 {key:'track',name:'Race track, 1920s',about:true,at:[track.x,track.z],show:[.3,99],close:420,
  text:'Bush races ran on the salt flat on the north side of the Swing Basin. The track is now hundreds of metres out, under Rainbow Channel.',source:link.tales,from:'Amity Tales'},
 {key:'point',name:'The old point',at:[-454,-300],show:[0,99],close:620,
  text:'In 1886 the land turned the corner here. By 1953 the sea had come in 350 yards, about 320 m.',source:link.plan,from:'1953 town plan'},
 {key:'pilot',name:'Pilot station, 1825',about:true,at:[-620,-120],show:[0,99],close:520,
  text:'Pilots guided ships through South Passage from about 1825. After the Sovereign was wrecked there in 1847, the station moved to Moreton Island. Nobody has pinned down where it stood.',source:link.tales,from:'Amity Tales'},
 {key:'jetty1936',name:'Jetty, 1936',at:[-1235,1178],show:[.55,2.6],close:300,
  text:'Drawn on the 1936 survey. Hayles built a kiosk and a jetty north of the Swing Basin, so this could be theirs.',source:link.guide,from:'2017 Straddie Guide'},
 {key:'basin',name:'Swing Basin',about:true,at:[-985,1490],show:[0,2.6],close:560,
  text:'Boats from the mainland anchored here for the races. We think it is the lagoon behind the spit on the 1953 survey. The photos no longer show it.',source:link.tales,from:'Amity Tales'}
]
// How much of a street is still land, 0 to 1.
export const streetLeft=(year,[,[a,b]])=>{const list=rings(year);let n=0;for(let i=0;i<40;i++){const k=(i+.5)/40;if(inside(list,a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k))n++}return n/40}
export const lineColours={1886:'#4fb0ff',1936:'#5fe08a',1953:'#ffa04d',1979:'#ffe066',1994:'#ff9ad5',2002:'#d9b3ff',2008:'#b9c8ff',2015:'#a8ecff',2019:'#c9ffe6',2022:'#ffffff',2026:'#ff5a4f'}
export const wide=([a,b])=>hypot(b[0]-a[0],b[1]-a[1])
// --- What the colours mean ------------------------------------------------------------------
// The 1953 plan and the 1980 map have colours of their own, read off the sheets.
const inks={1886:['#2f5fa8','High tide, 1886'],1936:['#2f7d4a','High tide, 1936'],1953:['#b5763c','High tide, 1953']}
export function keyFor({now,step},{map=false,lines=true}={}){
 const s=stops[step],sheet=originals[s.sheet]
 if(map&&s.sheet==='plan')return [...Object.values(inks).map(([colour,text])=>({colour,text})),{kind:'area',colour:'#f3bfae',text:'Land lost by 1953'}]
 if(map&&!sheet.photo)return [{colour:'#4a4a48',text:'Shore, from 1979 air photos'},{kind:'lots',colour:'#8b8b88',text:'Town lots'}]
 const past=stops.filter((q,i)=>q.mark&&now>i+.45&&(lines||q.year===1886&&!map)),first={kind:'lots',colour:'#ddd2a4',text:'First town lots, 1886'}
 if(!past.length)return map?[]:[first]
 return [...(map?[]:[{kind:'area',colour:'#b9675f',text:'Taken by the sea since 1886'}]),{kind:'lots',colour:'#ffab9b',text:map?'First town lots, 1886':'First lots, now under water'},
  past.length>1?{years:past.map(q=>[lineColours[q.year],q.year])}:{colour:lineColours[past[0].year],text:past[0].year+' shoreline'},
  ...(now>.3&&!map?[{kind:'dash',colour:'#f6e3ae',text:'Race track, about here'}]:[])]
}
