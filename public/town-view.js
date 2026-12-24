// Opens the concrete plant or the bus depot as it is today, in the shared viewer.
import {scenePlayer} from './scene-player.js'
import {sites} from './town-sites.js'

const {PI,min}=Math
export const views={
 plant:{all:'Whole site',tower:'Silo and hopper',bays:'Sand bays',trucks:'Trucks',street:'Street',top:'From above'},
 bus:{all:'Whole site',buses:'Buses',workshop:'Workshop',street:'Road and gate',top:'From above'}
}
// Where each view looks: a spot in the island frame, then turn, tilt and distance.
const looks={
 plant:{all:[[1235,-1962],-2.2,.72,152],tower:[[1220,-1963],.86,.3,56],bays:[[1237,-1956],-1.62,.6,46],trucks:[[1246,-1931],-2.35,.42,48],street:[[1222,-2014],1.02,.44,88],top:[[1231,-1972],PI/2,1.5,205]},
 bus:{all:[[817,-1836],1.25,.62,140],buses:[[814,-1819],-1.42,.42,50],workshop:[[828,-1851],1.95,.36,58],street:[[799,-1866],-1.05,.4,88],top:[[817,-1842],PI/2,1.5,190]}
}
export async function townViewer(T,host,{site:key='plant',online=true,lots=false,onStep=()=>{}}={}){
 const {createTown,stories,lengths}=await import('./town-3d.js'),small=min(innerWidth,innerHeight)<700,site=sites[key]
 let world
 const viewer=scenePlayer(T,host,{about:site.name+' as it is today',views:views[key],steps:stories[key],seconds:lengths[key],online,play:'Play a day',onStep,credit:'Aerial photo, 2022 · © State of Queensland, CC BY-NC',
  choices:[{key:'lots',label:'Lot lines',options:{off:'Today',on:'Lot lines'},value:lots?'on':'off',pick:v=>world.setLots(v==='on')}]})
 world=createTown(T,key,{detail:small?.5:1,online,lots})
 const [ox,oz]=site.centre,spot=([x,z],up=0)=>[x-ox,world.height(x-ox,z-oz)+up,z-oz]
 Object.assign(world,{
  view:name=>{const [at,yaw,pitch,range]=looks[key][name];return {centre:spot(at,name==='tower'?7:1.5),yaw,pitch,range}},
  sunFor:name=>name==='all'||name==='top'?null:{target:spot(looks[key][name][0]),size:name==='street'?62:44},
  lowest:()=>.05
 })
 viewer.show(world,{look:'all'})
 return viewer
}
