import {local} from './tunnel-plan.js?v=10';

// Selected Gumpi map streets only. Join shared vertices, never an arbitrary
// line crossing. Each stop gets one proposed access link to the nearest street.
export function roadLinks(graph,geo){
 const nodes=new Map(),streets=[],port=new Map();
 function node(x,z){
   const key=x+','+z;
   if(!nodes.has(key))nodes.set(key,{x,z,edges:[]});
   return nodes.get(key)
 }
 function join(a,b){
   if(a===b)return;
   const length=Math.hypot(a.x-b.x,a.z-b.z);
   a.edges.push({to:b,length});b.edges.push({to:a,length})
 }
 const townNodes=[],ends=new Set();
 // The two existing map layers have different coordinate precision. Coalesce
 // island vertices within 2 m of town vertices, without bridging street gaps.
 for(const layer of [geo.town,geo.island]){
   for(const [,kind,path] of layer.roads){
     if(!/^(primary|secondary|tertiary|residential|unclassified|living_street)(_link)?$/.test(kind))continue;
     let a;
     for(const point of path){
       const [x,z]=local(point);
       const b=townNodes.find(p=>Math.hypot(p.x-x,p.z-z)<=2)??node(x,z);
       if(!a)ends.add(b);
       if(a&&a!==b)streets.push({a,b,links:[]});
       a=b
     }
     if(a)ends.add(a)
   }
   if(layer===geo.town)townNodes.push(...nodes.values())
 }
 // Some junction vertices were simplified out of the through road.
 for(const p of ends)for(const street of streets){
   const {a,b}=street;
   if(p===a||p===b)continue;
   const dx=b.x-a.x,dz=b.z-a.z;
   const t=((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz);
   if(t>0&&t<1&&Math.hypot(a.x+t*dx-p.x,a.z+t*dz-p.z)<=2)street.links.push({at:p,t})
 }
 for(const s of graph.stops){
   let limit=120,match;
   for(const street of streets){
     const {a,b}=street,dx=b.x-a.x,dz=b.z-a.z;
     const t=Math.max(0,Math.min(1,((s.x-a.x)*dx+(s.z-a.z)*dz)/(dx*dx+dz*dz)));
     const x=a.x+dx*t,z=a.z+dz*t,d=Math.hypot(s.x-x,s.z-z);
     if(d<=limit){limit=d;match={street,t,x,z}}
   }
   if(!match)continue;
   const {street,t,x,z}=match;
   const at=t===0?street.a:t===1?street.b:node(x,z);
   street.links.push({at,t});
   const access={x:s.x,z:s.z,edges:[]};
   join(access,at);port.set(s,access)
 }
 for(const {a,b,links} of streets){
   let prev=a;
   for(const {at} of links.sort((l,r)=>l.t-r.t)){join(prev,at);prev=at}
   join(prev,b)
 }
 const paths=new Map();
 for(const [from,start] of port){
   const todo=new Set([start]),dist=new Map([[start,0]]),via=new Map();
   while(todo.size){
     let here;
     for(const p of todo)if(!here||dist.get(p)<dist.get(here))here=p;
     todo.delete(here);
     for(const {to,length} of here.edges){
       const d=dist.get(here)+length;
       if(d>=(dist.get(to)??Infinity))continue;
       dist.set(to,d);via.set(to,here);todo.add(to)
     }
   }
   const choices=new Map();
   for(const [to,end] of port){
     if(from===to||!dist.has(end))continue;
     const path=[];
     for(let p=end;p;p=via.get(p))path.push(p);
     choices.set(to,{to,path:path.reverse(),length:dist.get(end)})
   }
   paths.set(from,choices)
 }
 return {paths,streets}
}

// Keep available tunnel journeys. Otherwise enter and leave at the nearest
// reachable open stop. Prefer a shorter direct street route over doubling back.
export function surfaceRouter(graph,roads,opened,route){
 const entries=new Map();
 for(const s of graph.stops){
   if(s.edges.some(e=>opened.has(e.block))){entries.set(s,{to:s,length:0});continue}
   let closest;
   for(const leg of roads.paths.get(s)?.values()||[]){
     if(leg.to.edges.some(e=>opened.has(e.block))&&(!closest||leg.length<closest.length))closest=leg
   }
   entries.set(s,closest)
 }
 return t=>{
   const first=entries.get(t.from),last=entries.get(t.to);
   const direct=roads.paths.get(t.from)?.get(t.to);
   if(first&&last&&first.to!==last.to){
     const path=route({from:first.to,to:last.to});
     if(path){
       const length=path.reduce((n,e)=>n+e.block.length,first.length+last.length);
       if(!direct||length<=direct.length)return {route:path,legs:[first,last].filter(x=>x.path),entry:first.length}
     }
   }
   if(direct)return {route:[],legs:[direct],entry:0}
   return {route:null,legs:[],entry:0}
 }
}
