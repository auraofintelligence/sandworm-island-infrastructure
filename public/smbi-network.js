import {local} from './tunnel-plan.js';
import {options} from './smbi-corridor.js';
export const key='sandworm.smbi.network.1';
export const equipment=['Pump','Repeater','Valve','Access shaft','Sump','Sensor','Transformer','Fibre splice','Ventilation','Robot dock','Treatment','Surface connection'];
export const blank=()=>({version:1,nodes:[],edges:[]});
export function addNode(net,lon,lat,z,name='',devices=[]){
 const n={id:crypto.randomUUID(),lon,lat,z,name,devices};net.nodes.push(n);return n
}
export function connect(net,a,b,section=null){
 if(a===b||net.edges.some(e=>e.a===a&&e.b===b||e.a===b&&e.b===a))return;
 const e={id:crypto.randomUUID(),a,b,section};net.edges.push(e);return e
}
export function end(net,id){return net.nodes.find(n=>n.id===id)}
export const xy=n=>local([n.lon,n.lat]);
export function measure(net,e){
 const a=end(net,e.a),b=end(net,e.b),[x,y]=xy(a),[u,v]=xy(b);
 const plan=Math.hypot(u-x,v-y),rise=b.z-a.z;
 return {a,b,plan,rise,length:Math.hypot(plan,rise),grade:plan?rise/plan*100:null}
}
export function split(net,e,t){
 if(!(t>0&&t<1)||!net.edges.includes(e))throw Error('Invalid split');
 const {a,b}=measure(net,e),mid=k=>a[k]+(b[k]-a[k])*t;
 const n=addNode(net,mid('lon'),mid('lat'),mid('z'));
 const second=connect(net,n.id,e.b,structuredClone(e.section));
 if(e.street)second.street=e.street;
 e.b=n.id;
 return n
}
export function merge(net,from,to){
 if(from===to)return;
 const a=end(net,from),b=end(net,to);
 b.devices=[...new Set([...b.devices,...a.devices])];
 if(!b.name)b.name=a.name;
 const moving=net.edges.filter(e=>e.a===from||e.b===from);
 removeNode(net,from);
 for(const e of moving)connect(net,e.a===from?to:e.a,e.b===from?to:e.b,e.section)
}
export function removeNode(net,id){
 net.nodes=net.nodes.filter(n=>n.id!==id);
 net.edges=net.edges.filter(e=>e.a!==id&&e.b!==id)
}
const range=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
export function validSection(s){
 if(s===null)return true;
 if(!s||!['all','wet','dry','gas'].includes(s.scenario)||typeof s.crew!=='boolean'||(s.crew&&s.scenario==='gas')||
 !range(s.robot,0,2500)||!range(s.bore,.3,8)||!range(s.gap,0,500)||!range(s.wall,0,500)||!range(s.cut,.3,10))return false;
 const rows=options(s.scenario);
 return Array.isArray(s.items)&&s.items.length===rows.length&&s.items.every((v,i)=>Array.isArray(v)&&v[0]===rows[i].id&&range(v[1],1,2000)&&Number.isInteger(v[2])&&range(v[2],0,12))
}
export function validate(net){
 const ids=new Set(),pairs=new Set();
 const id=k=>typeof k==='string'&&/^[a-zA-Z0-9-]{1,60}$/.test(k)&&!ids.has(k)&&ids.add(k);
 if(net?.version!==1||!Array.isArray(net.nodes)||!Array.isArray(net.edges)||net.nodes.length>3000||net.edges.length>6000)throw Error();
 for(const n of net.nodes){
   if(!id(n.id)||!range(n.lon,153.32,153.46)||!range(n.lat,-27.74,-27.54)||!range(n.z,-500,500)||typeof n.name!=='string'||n.name.length>60||!Array.isArray(n.devices)||n.devices.length>equipment.length||!n.devices.every(v=>equipment.includes(v)))throw Error()
 }
 const nodes=new Set(ids);
 for(const e of net.edges){
   const pair=[e.a,e.b].sort().join('/');
   if((e.street!==undefined&&(typeof e.street!=='string'||e.street.length>100))||!id(e.id)||!nodes.has(e.a)||!nodes.has(e.b)||e.a===e.b||pairs.has(pair)||!validSection(e.section))throw Error();
   pairs.add(pair)
 }
 return net
}
