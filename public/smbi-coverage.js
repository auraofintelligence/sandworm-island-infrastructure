import {blank,xy} from './smbi-network.js';
import {local} from './tunnel-plan.js';

// Coincident vertices are shared. Crossings with no common vertex remain separate.
export function streets(roads){
 const net=blank(),points=new Map(),seen=new Set();
 for(const [name,island,,paths] of roads)for(const path of paths){
   let prev;
   for(const [lon,lat] of path){
     const id=lon+','+lat;
     if(!points.has(id)){
       const n={id:'n'+points.size,lon,lat,z:-8,name,devices:[]};
       points.set(id,n);net.nodes.push(n)
     }
     const n=points.get(id);
     if(prev&&prev!==n){
       const k=[prev.id,n.id].sort().join('/');
       if(!seen.has(k)){
         seen.add(k);net.edges.push({id:'s'+net.edges.length,a:prev.id,b:n.id,street:name,section:null})
       }
     }
     prev=n
   }
 }
 return net
}
export function segments(net){
 const nodes=new Map(net.nodes.map(n=>[n.id,n]));
 return net.edges.map(e=>{
   const a=nodes.get(e.a),b=nodes.get(e.b),[x,y]=xy(a),[u,v]=xy(b);
   return {e,a,b,x,y,u,v,length:Math.hypot(u-x,v-y,b.z-a.z)}
 })
}
export function project(x,y,s){
 const dx=s.u-s.x,dy=s.v-s.y,len=dx*dx+dy*dy;
 const t=len?Math.max(0,Math.min(1,((x-s.x)*dx+(y-s.y)*dy)/len)):0;
 const u=s.x+t*dx,v=s.y+t*dy;
 return {distance:Math.hypot(x-u,y-v),t,u,v,s}
}
// Search a tree of bounding boxes. A branch is a plan-distance estimate,
// never a proposed crossing of intervening properties or waterways.
function tree(rows,axis=0){
 const a=Math.min(...rows.map(s=>Math.min(s.x,s.u))),b=Math.max(...rows.map(s=>Math.max(s.x,s.u)));
 const c=Math.min(...rows.map(s=>Math.min(s.y,s.v))),d=Math.max(...rows.map(s=>Math.max(s.y,s.v)));
 const box={a,b,c,d};
 if(rows.length<=10)return {...box,rows};
 rows.sort((p,q)=>axis?p.y-q.y:p.x-q.x);
 const i=rows.length>>1;
 return {...box,left:tree(rows.slice(0,i),1-axis),right:tree(rows.slice(i),1-axis)}
}
export function branches(spans,addresses){
 if(!spans.length)return [];
 const root=tree(spans.slice());
 return addresses.map(p=>{
   const [x,y]=local(p);
   let d=Infinity,nearest;
   const bound=b=>Math.max(0,b.a-x,x-b.b,b.c-y,y-b.d);
   function visit(b){
     if(bound(b)>d)return;
     if(b.rows){
       for(const s of b.rows){
         const q=project(x,y,s);
         if(q.distance<d){d=q.distance;nearest=q}
       }
     }else if(bound(b.left)<bound(b.right)){visit(b.left);visit(b.right)}
     else{visit(b.right);visit(b.left)}
   }
   visit(root);
   return {x,y,island:p[2],...nearest}
 })
}
