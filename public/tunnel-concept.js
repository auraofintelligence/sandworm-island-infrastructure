import {valid,example} from './tunnel-plan.js';

export const colours=['#37e5c0','#ff805d','#68adff','#ffd856','#df8dff','#9bea62','#ff85bb','#e7ecff','#fa4357','#9088ff','#dec294','#6ae0ff'];
export const maxLines=12,maxHandles=600,fileLimit=256*1024;
export const defaultView={turn:-22,pitch:43,exag:6,sat:true,speed:1};
export const defaultDig={diameter:null,yield:50,all:true};
export function takeoff(metres,dig){
 const gross=Math.PI*dig.diameter**2/4*metres,usable=gross*dig.yield/100;
 return {gross,usable,rest:gross-usable}
}
export function initial(draft=example()){
 return {version:2,title:'Dunwich loop',active:0,dig:{...defaultDig},view:{...defaultView},
   lines:[{name:'Dunwich',colour:colours[0],points:draft.points,loop:draft.loop}]}
}
function check(condition){
 if(!condition)throw new Error('Invalid Tunnel Studio concept')
}
const label=(s,n)=>typeof s==='string'&&s.length<=n&&!/[\u0000-\u001f]/.test(s);
const inside=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
export function concept(value){
 check(value?.version===2&&label(value.title,64)&&value.view);
 const {turn,pitch,exag,sat,speed}=value.view;
 check(inside(turn,-180,180)&&inside(pitch,0,70)&&[1,3,6].includes(exag)&&typeof sat==='boolean'&&[1,3,10].includes(speed));
 check(Array.isArray(value.lines)&&inside(value.lines.length,1,maxLines)&&inside(value.active,0,value.lines.length-1));
 const dig=value.dig;
 check(dig&&typeof dig.all==='boolean'&&inside(dig.yield,0,100)&&dig.yield%5===0);
 check(dig.diameter===null||(typeof dig.diameter==='number'&&inside(dig.diameter*10,10,60)));
 let total=0;
 const lines=value.lines.map(line=>{
   check(valid(line)&&label(line.name,32)&&typeof line.colour==='string'&&/^#[a-f0-9]{6}$/i.test(line.colour));
   total+=line.points.length;check(total<=maxHandles);
   const points=line.points.map(({lon,lat,depth,name})=>({lon,lat,depth,name}));
   return {name:line.name,colour:line.colour,points,loop:line.loop}
 });
 return {version:2,title:value.title,active:value.active,dig:{diameter:dig.diameter,yield:dig.yield,all:dig.all},view:{turn,pitch,exag,sat,speed},lines}
}
export function loadDraft(storage){
 const current=storage.getItem('sandworm.tunnel.v2');
 if(current)return concept(JSON.parse(current));
 const old=JSON.parse(storage.getItem('sandworm.tunnel.v1'));
 return valid(old)?initial(old):null
}
// Use compact tuples in URL fragments. Keep original coordinates and Unicode names.
export function encode(project){
 const {version,title,active,view,dig,lines}=concept(project);
 const rows=lines.map(l=>[l.name,l.colour,l.loop,l.points.map(p=>[p.lon,p.lat,p.depth,p.name])]);
 const bytes=new TextEncoder().encode(JSON.stringify([version,title,active,view,dig,rows]));
 let text='';for(const b of bytes)text+=String.fromCharCode(b);
 return btoa(text).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}
export function decode(token){
 check(typeof token==='string'&&token.length<=fileLimit&&/^[A-Za-z0-9_-]+$/.test(token));
 const bytes=Uint8Array.from(atob(token.replaceAll('-','+').replaceAll('_','/')),ch=>ch.charCodeAt(0));
 const [version,title,active,view,dig,rows]=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
 check(Array.isArray(rows)&&rows.length<=maxLines);
 const lines=rows.map(([name,colour,loop,points])=>{
   check(Array.isArray(points)&&points.length<=250);
   return {name,colour,loop,points:points.map(([lon,lat,depth,name])=>({lon,lat,depth,name}))}
 });
 return concept({version,title,active,view,dig,lines})
}
