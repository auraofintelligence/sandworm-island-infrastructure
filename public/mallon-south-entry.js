import {spine} from './mallon-layout.js?v=2';
import {fitsRect,overlapsRect} from './mallon-campus.js?v=5';

// In the shed frame the factory faces +X and the launch travels −X.
// Distances here are centreline arc lengths. The EV leaves the gate
// straight, rounds the apron and straightens again before entering the bay.
function approach(x,z,radius){
 const paths=[];
 let length=0,angle=Math.PI;
 function section(run,curvature=0){
   const a=angle,X=x,Z=z;
   function at(d){
     const angle=a+curvature*d;
     return {angle,x:X+(curvature?(Math.sin(a)-Math.sin(angle))/curvature:-Math.cos(a)*d),
       z:Z+(curvature?(Math.cos(a)-Math.cos(angle))/curvature:Math.sin(a)*d)}
   }
   paths.push({at,start:length});
   length+=run;
   ({x,z,angle}=at(run))
 }
 // Both turns follow a common tangent around the outside of the plant.
 // Hold a straight run at each door while both saddles clear the jambs.
 const lead=3,tail=2.5,dx=tail-x-lead,dz=-z-2*radius;
 const theta=Math.atan2(dz,dx);
 section(lead);
 section(radius*theta,-1/radius);
 section(Math.hypot(dx,dz));
 section(radius*(Math.PI-theta),-1/radius);
 section(tail);
 function point(s){
   for(let i=paths.length-1;i>=0;i--)if(s>=paths[i].start)return paths[i].at(s-paths[i].start);
   return paths[0].at(s)
 }
 return {length,point}
}

// The reserved strips bound the turning 4.50 × 2.42 m vehicle. The factory
// apron and the launch pad already reserve the two portal crossings.
function coverage(path,e){
 const {length,point}=path,step=.5,first=Math.floor(e/step);
 const strips=[];
 // With the tightest turn at radius 3 m, a corner travels <1.86 m
 // per metre at the centre. 5 cm padding covers each half-sample.
 const N=Math.ceil((length-2.5)/.05);
 for(let j=0;j<=N;j++){
   const {x,z,angle}=point(j*(length-2.5)/N);
   const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle)),hx=2.25*c+1.21*s+.05,hz=2.25*s+1.21*c+.05;
   const a=Math.max(first,Math.floor((x-hx)/step)),b=Math.ceil((x+hx)/step);
   for(let i=a;i<b;i++){
      const col=strips[i-first]??={lo:Infinity,hi:-Infinity,end:-Infinity};
      col.end=Math.max(col.end,x+hx);col.lo=Math.min(col.lo,z-hz);col.hi=Math.max(col.hi,z+hz);
   }
 }
 return strips.map(({lo,hi,end},i)=>{
   const l=Math.max(e,(i+first)*step),r=Math.min(end,(i+first+1)*step);
   return [(l+r)/2,(lo+hi)/2,r-l,hi-lo]
 })
}

const layouts={
 'shared-north':[[9,0],[-50,-16],[-47,27],[-24,-36]],
 north:[[8,-11],[-50,-16],[-47,27],[-24,-36]],
 original:[[5,-4],[-50,-16],[-47,27],[-24,-36]],
 south:[[-23,-3],[50,-17],[31,26],[-60,-36]],
 both:[[-24,-4],[51,-17.5],[30,26],[-60,-36]]
};

// Positions are in the South parcel's study frame. Keep the feed
// gate in place as extra banks are added at the far end of the spine.
export function southEntry(parcel,pad,bays,option){
 if(!Number.isInteger(bays)||bays<1||bays>8)return null;
 const {x,z,angle}=pad,c=Math.cos(angle),s=Math.sin(angle);
 if(![x,z,angle].every(Number.isFinite))return null;
 const world=(u,v)=>({x:x+u*c+v*s,z:z-u*s+v*c,angle});
 const launch={...world(-27.5,0),width:55,depth:12};
 if(!fitsRect(parcel,launch))return null;
 const key=Object.hasOwn(layouts,option)?option:launch.x>28?'original':angle>.94?'south':'both';
 const [[fx,fz],[sx,sz],garden,office]=layouts[key];
 const e=(fx-x)*c-(fz-z)*s+31.5,v=(fx-x)*s+(fz-z)*c;
 // Reserve room for the exit, the tangent and the final
 // bend. Leave the complete 44 m plant clear of the launch footprint.
 if(e>-12||e<-32||v>-28||v<-40)return null;
 const hub={...world(e-8,v),angle:angle+Math.PI};
 const shop={x:sx,z:sz,width:52,depth:34,angle:Math.PI/2};
 const plant=spine(bays);
 const fixed=[launch,{...world(e-plant.width/2,v),width:plant.width,depth:plant.height},shop,
   {x:garden[0],z:garden[1],width:38,depth:30},{x:office[0],z:office[1],width:16,depth:11}];
 if(fixed.some((a,i)=>!fitsRect(parcel,a)||fixed.slice(i+1).some(b=>overlapsRect(a,b))))return null;
 const path=approach(e,v,key==='both'?3.125:3.75);
 const lanes=coverage(path,e).map(([u,v,width,depth])=>({...world(u,v),width,depth}));
 if(lanes.some(a=>!fitsRect(parcel,a)||fixed.some(b=>overlapsRect(a,b))))return null;
 return {hub,shop,lanes,pins:{garden:[...garden],office:[...office]},...path}
}
