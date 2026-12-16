import {northSite,spine} from './mallon-layout.js?v=2';
import {apron,workshopSite} from './mallon-workshop.js?v=3';
import {hardstand,deckOffset} from './mallon-hardstand.js';

const programs=[
 ['wash','Water recovery'],['bags','Sandbags'],['reef','Reef modules'],
 ['parts','Stops & stations'],['ballast','Gravity storage'],['power','Solar & power']
];
const rectangle=(x,z,width,depth)=>({x,z,width,depth});
const limits=values=>[Math.min(...values),Math.max(...values)];

// Each local +X points along (cos θ, −sin θ) in yard space, matching
// Three.js Y yaw. Check separation on both rectangles' pairs of axes.
export function overlapsRect(a,b,gap=0){
 const dx=a.x-b.x,dz=a.z-b.z,A=a.angle||0,B=b.angle||0;
 const w=(a.width??a.w)/2,d=(a.depth??a.d)/2,W=(b.width??b.w)/2,D=(b.depth??b.d)/2;
 const margin=gap-1e-7;
 if(!A&&!B)return Math.abs(dx)<w+W+margin&&Math.abs(dz)<d+D+margin;
 const C=Math.abs(Math.cos(A-B)),S=Math.abs(Math.sin(A-B));
 const u=Math.cos(A),v=Math.sin(A),c=Math.cos(B),s=Math.sin(B);
 return Math.abs(dx*u-dz*v)<w+C*W+S*D+margin&&Math.abs(dx*v+dz*u)<d+S*W+C*D+margin&&
   Math.abs(dx*c-dz*s)<W+C*w+S*d+margin&&Math.abs(dx*s+dz*c)<D+S*w+C*d+margin
}

// Testing the four corners alone misses the recessed edge of the North
// parcel. Transform its boundary segments into the rectangle's frame.
export function fitsRect(parcel,{x,z,width,depth,angle=0}){
 if(![x,z,width,depth,angle].every(Number.isFinite)||width<=0||depth<=0)return false;
 const {lot,fits}=parcel,w=width/2,d=depth/2;
 if(!angle)return fits(x,z,w,d);
 if(!fits(x,z,0,0))return false;
 const c=Math.cos(angle),s=Math.sin(angle);
 let a,b;
 for(let i=0;i<=lot.length;i++){
   const [X,Z]=lot[i%lot.length],u=(X-x)*c-(Z-z)*s,v=(X-x)*s+(Z-z)*c;
   if(i&&Math.min(a,u)<=w&&Math.max(a,u)>=-w&&Math.min(b,v)<=d&&Math.max(b,v)>=-d&&
     Math.abs(a*v-u*b)<=w*Math.abs(v-b)+d*Math.abs(u-a))return false;
   a=u;b=v
 }
 return true
}

export function padConflict(footprints,plan){
 if(!plan)return false;
 const fixed=[...plan.occupied,...plan.roads,...plan.zones,...plan.solar];
 return footprints.some(p=>fixed.some(a=>overlapsRect(p,a))||
   plan.trees.some(([x,z,r])=>overlapsRect(p,rectangle(x,z,r*2,r*2))))
}

// For a turned yard, find where an axis-aligned access road can touch
// either pad without clipping a corner. Intersect each face with the two
// sides of the road, retaining the furthest edge across the whole lane.
function accessLinks(pads,lane,clear){
 const links=[];
 for(const {x,z,width,depth,angle} of pads){
   const c=Math.cos(angle),s=Math.sin(angle);
   const corners=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([i,j])=>
     [x+(i*width*c+j*depth*s)/2,z+(j*depth*c-i*width*s)/2]);
   for(const alongZ of [true,false]){
     const points=alongZ?corners:corners.map(([X,Z])=>[Z,X]);
     const [lo,hi]=limits(points.map(([u])=>u));
     for(const k of [0,.25,.5,.75,1]){
       const start=lo+k*(hi-lo-lane),end=start+lane,across=start+lane/2,edges=[];
       for(let i=0;i<4;i++){
         const [a,b]=points[i],[u,v]=points[(i+1)%4];
         if(a>=start&&a<=end)edges.push(b);
         for(const cut of [start,end]){
           if((a<cut)!==(u<cut))edges.push(b+(v-b)*(cut-a)/(u-a))
         }
       }
       for(const sign of [-1,1]){
         const edge=sign<0?Math.min(...edges):Math.max(...edges);
         for(const length of [8,16,30,48,68]){
           const mid=edge+sign*length/2;
           const link=alongZ?rectangle(across,mid,lane,length):rectangle(mid,across,length,lane);
           if(!clear(link))break;
           links.push({link,alongZ,sign,across,edge:edge+sign*length})
         }
       }
     }
   }
 }
 return links
}

// Try a connected block of six removable work pads on the free side of
// the mould banks. Keep both the pilot and the workshop where the user put them.
// This packing exercise checks plan rectangles against the traced study area.
// It cannot establish access rights, slope, ground conditions or safe clearances.
export function campusLayout(sx,sz,bays,site,footprints=[],siteLayout=northSite,pins={}){
 const {lot,fits,compact}=siteLayout;
 if(site===undefined)site=workshopSite(sx,sz,bays,false,siteLayout);
 const [left,right]=limits(lot.map(([x])=>x)),[top,bottom]=limits(lot.map(([,z])=>z));
 const inside=(a,pad=0)=>fits(a.x,a.z,a.width/2+pad,a.depth/2+pad);
 const {plantYaw=0,shopYaw=0,lanes=[]}=site||{};
 const reserved=lanes.length?[...footprints,...lanes]:footprints;
 const plant=spine(bays),c=Math.cos(plantYaw),s=Math.sin(plantYaw);
 const hub={x:sx+plant.centre*c,z:sz-plant.centre*s,width:plant.width,depth:plant.height,angle:plantYaw};
 const occupied=[hub];
 if(site)occupied.push({x:sx+site.dx,z:sz+site.dz,width:site.shopWidth??apron.width,depth:site.shopDepth??apron.depth,angle:shopYaw});
 const shed=occupied[1]||hub;
 const bounds=[(left+right)/2,(top+bottom)/2,right-left,bottom-top];
 const free=(a,margin=0)=>inside(a,margin)&&!occupied.some(b=>overlapsRect(a,b))&&
   !reserved.some(p=>overlapsRect(p,a,Math.max(.5,margin)));
 // Manual locations take priority over removable pads and plantings.
 const buildings={garden:[38,30],office:[16,11]};
 const pinned={};
 for(const [key,size] of Object.entries(buildings)){
   const point=pins[key];
   if(!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite))continue;
   const pad=rectangle(...point,...size);
   if(free(pad,1)&&!occupied.some(b=>overlapsRect(pad,b,1))){
     occupied.push(pad);
     pinned[key]=pad
   }
 }
 const lane=7;
 const independent=plantYaw||shopYaw||lanes.length||site?.shopWidth||site?.shopDepth;
 let best;
 // South uses its smaller footprint for production, the crew and launch.
 // When a single bank pair is narrower than its shed the usual straight
 // approaches can miss a clear side gate. Try all edges before relocating.
 const approaches=compact?[]:independent?[true]:hub.width<shed.width?[false,true]:[false];
 for(const allEdges of approaches){
   const links=allEdges?accessLinks([hub,shed],lane,free):null;
   for(const k of [1,.85,.72,.6]){
     const width=39*k,depth=29*k;
     for(const [cols,rows] of [[3,2],[2,3],[6,1]]){
       const W=cols*(width+lane)+lane,D=rows*(depth+lane)+lane;
       if(links){
         for(const {link,alongZ,sign,across,edge} of links){
           const along=edge+sign*(alongZ?D:W)/2;
           const room=((alongZ?W:D)-lane)/2;
           for(const t of [0,-.5,.5,-1,1,-.75,.75,-.25,.25]){
             const cross=across+t*room;
             const block=alongZ?rectangle(cross,along,W,D):rectangle(along,cross,W,D);
             if(!free(block,5))continue;
             const score=Math.hypot(block.x-sx,block.z-sz)+Math.max(link.width,link.depth);
             if(!best||score<best.score)best={block,link,width,depth,lane,cols,rows,score}
           }
         }
         continue
       }
       for(const sign of [1,-1]){
         // Attach the access lane to a clear edge, including when the yard is moved.
         const test=(block,link)=>{
           if(!free(block,5)||!free(link))return;
           const score=Math.hypot(block.x-(sx+12),block.z-sz)+(cols===2?8:cols===6?60:0)+(sign<0?3:0);
           if(!best||score<best.score)best={block,link,width,depth,lane,cols,rows,score}
         };
         for(let x=left+W/2+5;x<=right-W/2-5;x+=2){
           const min=Math.max(hub.x-hub.width/2,x-W/2)+lane/2;
           const max=Math.min(hub.x+hub.width/2,x+W/2)-lane/2;
           if(min>max)continue;
           const fronts=site&&sign*site.dz>0?[hub,occupied[1]]:[hub];
           for(const pad of fronts){
             const lo=Math.max(min,pad.x-pad.width/2+lane/2),hi=Math.min(max,pad.x+pad.width/2-lane/2);
             if(lo>hi)continue;
             const edge=pad.z+sign*pad.depth/2,gate=Math.min(hi,Math.max(lo,sx+12.4));
             for(const length of [8,24,40]){
               test(rectangle(x,edge+sign*(length+D/2),W,D),rectangle(gate,edge+sign*length/2,lane,length))
             }
           }
         }
         for(let z=top+D/2+5;z<=bottom-D/2-5;z+=2){
           const edge=hub.x+sign*hub.width/2;
           for(const laneZ of [sz+19.2,sz-19.2]){
             if(Math.abs(laneZ-z)+2.6>D/2)continue;
             test(rectangle(edge+sign*(8+W/2),z,W,D),rectangle(edge+sign*4,laneZ,8,5.2))
           }
         }
       }
     }
     if(best)break
   }
   if(best)break
 }
 const roads=[],zones=[],trees=[],solar=[];
 let products=[bounds[0],bounds[1],bounds[3]*1.1];
 if(best){
   const {block,link,width,depth,lane,cols,rows}=best;
   const {x,z,width:W,depth:D}=block;
   products=[x,z,Math.max(D+15,W*.81)];
   const x0=x-W/2+lane/2,z0=z-D/2+lane/2;
   roads.push(link);
   for(let i=0;i<=rows;i++)roads.push(rectangle(x,z0+i*(depth+lane),W,lane));
   for(let j=0;j<=cols;j++)for(let i=0;i<rows;i++){
     const X=x0+j*(width+lane),Z=z0+(i+.5)*(depth+lane);
     roads.push(rectangle(X,Z,lane,depth));
     if(j<cols)zones.push(rectangle(X+(width+lane)/2,Z,width,depth))
   }
   // Put the water plant by the feed from the existing separator.
   const distance=a=>Math.hypot(a.x-sx-9*(c-s),a.z-sz+9*(s+c));
   zones.sort((a,b)=>distance(a)-distance(b));
   zones.forEach((zone,i)=>Object.assign(zone,{id:programs[i][0],label:programs[i][1]}));
   // Show an opening through the planted edge. No road alignment outside
   // the sketch boundary is inferred.
   const sorted=[...roads].filter(a=>a.width===lane).sort((a,b)=>b.z-a.z);
   for(const avenue of sorted){
     const start=avenue.z+avenue.depth/2+lane;
     if(start<z+D/2-.01)continue;
     let length=0;
     const extension=n=>rectangle(avenue.x,start+n/2,lane,n);
     while(length<bottom-start&&free(extension(length+1),.4)&&!overlapsRect(link,extension(length+1)))length++;
     if(length>1){roads.push(extension(length));break}
   }
 }
 const available=(a,pad)=>free(a,pad)&&![...roads,...zones,...solar].some(b=>overlapsRect(a,b,pad));
 // Preserve the production access lanes. Place the archive behind the shed
 // and the office alongside it, with the glazed entrance facing +Z. If a
 // moved plant blocks either position, try the nearest clear ground first.
 function reserve(key,dx,dz){
   if(pinned[key])return pinned[key];
   const [width,depth]=buildings[key];
   const clear=a=>available(a,1)&&!occupied.some(b=>overlapsRect(a,b,1));
   let pad=rectangle(shed.x+dx,shed.z+dz,width,depth);
   if(!clear(pad)){
     pad=null;
     let best=Infinity;
     for(let x=left+width/2+1;x<right-width/2;x+=2)for(let z=top+depth/2+1;z<bottom-depth/2;z+=2){
       const score=(x-shed.x)**2+(z-shed.z)**2;
       if(score>=best)continue;
       const candidate=rectangle(x,z,width,depth);
       if(clear(candidate)){pad=candidate;best=score}
     }
   }
   if(pad)occupied.push(pad);
   return pad
 }
 const garden=compact?reserve('garden',46,0):reserve('garden',0,-(shed.depth/2+16));
 const office=compact?reserve('office',76,-12.5):reserve('office',shed.width/2+10,shed.depth/2-7.5);
 // Spare ground can support additional rows of solar panels. Leave room
 // between them and between the arrays and the perimeter vegetation.
 const rowsFrom=compact?bottom-14:top+24,colsFrom=compact?right-21:left+29;
 for(let z=rowsFrom;z<bottom-(compact?12:20);z+=23)for(let x=colsFrom;x<right-(compact?18:25);x+=33){
   const plot=rectangle(x,z,27,16);
   if(available(plot,3))solar.push(plot)
 }
 // The traced polygons have opposite windings. Point both planting rows
 // inward, including around the notch in the North boundary.
 const inward=Math.sign(lot.reduce((area,[x,z],j)=>{
   const [X,Z]=lot[(j+1)%lot.length];
   return area+z*X-x*Z
 },0));
 for(let j=0;j<lot.length;j++){
   const [x,z]=lot[j],[X,Z]=lot[(j+1)%lot.length],length=Math.hypot(X-x,Z-z);
   const dx=(X-x)/length,dz=(Z-z)/length;
   for(const row of [0,1])for(let i=2+row*2.3;i<length;i+=row?5.3:3.3){
     const r=(row?2.16:1.44)+.38*Math.sin(2.7*i+j),offset=(row?7.25:3.1)*inward;
     const tx=x+i*dx+offset*dz,tz=z+i*dz-offset*dx;
     if(available(rectangle(tx,tz,2*r,2*r),.16))trees.push([tx,tz,r])
   }
 }
 return {bounds,products,zones,roads,trees,occupied,solar,garden,office}
}

// Site furniture and process examples share a handful of instanced geometries.
// No volume or power is credited to the production ledger by this visual model.
export function createCampus(T,assembly,sx,sz,bays,site,footprints=[],siteLayout=northSite,pins={}){
 const plan=campusLayout(sx,sz,bays,site,footprints,siteLayout,pins),root=new T.Group();
 root.name=siteLayout.name+(siteLayout.compact?' – grounds':' – reuse and power');assembly.add(root);
 root.position.y=.36;
 const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,20);
 const ring=new T.TorusGeometry(1,.135,6,24),hopper=new T.CylinderGeometry(1,.32,1,16);
 const stone=new T.IcosahedronGeometry(1,0),sack=new T.SphereGeometry(1,10,6);
 const tool=new T.Object3D(),sets=new Map(),axis=new T.Vector3(0,1,0);
 const steel=0x21414b,light=0xe6ece7,slate=0x43545a,amber=0xeaa134,
   concrete=0xe1d6c2,teal=0x168478,blue=0x265578,water=0x53baca,sand=0xd9b27b;
 let x0=0,z0=0,y0=0,k=1;
 function place(geo,c,x,y,z,a,h,b){
   tool.position.set(x0+k*x,y0+k*y,z0+k*z);tool.scale.set(k*a,k*h,k*b);tool.updateMatrix();
   if(!sets.has(geo))sets.set(geo,[]);
   sets.get(geo).push([tool.matrix.clone(),new T.Color(c)])
 }
 function box(c,x,y,z,w,h,d,tilt=0){
   tool.rotation.set(tilt,0,0);place(cube,c,x,y,z,w,h,d)
 }
 function drum(c,x,y,z,r,h,geo=round){
   tool.rotation.set(0,0,0);place(geo,c,x,y,z,r,h,r)
 }
 function strut(c,a,b,r){
   const u=new T.Vector3(...a),v=new T.Vector3(...b).sub(u);
   const m=u.addScaledVector(v,.5),l=v.length();
   tool.quaternion.setFromUnitVectors(axis,v.normalize());place(round,c,m.x,m.y,m.z,r,l,r)
 }
 function label(name){
   if(typeof document==='undefined')return;
   const c=document.createElement('canvas');c.width=768;c.height=112;
   const ctx=c.getContext('2d');ctx.fillStyle='#0e3139';ctx.fillRect(0,0,768,112);
   ctx.fillStyle='#f4b347';ctx.fillRect(0,0,17,112);
   ctx.fillStyle='white';ctx.font='600 76px Arial';ctx.textAlign='center';ctx.fillText(name,393,82,708);
   const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8;
   const sign=new T.Mesh(new T.PlaneGeometry(26*k,3.79*k),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}));
   sign.position.set(x0,y0+k*1.55,z0+k*11.45);sign.rotation.x=-1.02;root.add(sign);
   for(const x of [-10,10])box(steel,x,.8,11.45,.21,1.6,.21)
 }
 root.add(hardstand(T,plan,siteLayout,[...footprints,...(site?.lanes||[])]));
 // Layer taller trees behind a low planting strip. Keep openings for gates.
 for(const [x,z,r] of plan.trees){
   const h=r*1.82;
   drum(0x4a382b,x,h*.56,z,.105*r,h*1.16);
   drum(0x507347,x,.55,z,r,.96,stone);
   for(let i=0;i<4;i++){
     const a=i*2.09+x*.79,off=i===3?0:.34*r;
     const col=[0x527748,0x416e52,0x305e4b,0x789252][i];
     tool.rotation.set(0,a,0);
     place(stone,col,x+off*Math.cos(a),h+(i===3 ? .58 : .12)*r,z+off*Math.sin(a),.64*r,.79*r,.61*r)
   }
 }
 const solarRack=(...values)=>solarCanopy(box,...values);
 for(const {x,z,width,depth} of plan.solar){
   for(const offset of [-.33,0,.33])solarRack(x,z+depth*offset,width-.7,4.3,2.38)
 }
 function gantry(x,z,w,d){
   for(const side of [-1,1]){
     const u=x+side*w/2;
     for(const v of [-1,1])box(steel,u,2.85,z+v*d/2,.32,5.7,.32);
     box(steel,u,5.65,z,.4,.34,d+.48)
   }
   box(amber,x,6,z,w+.6,.49,.53);
   box(steel,x-1,5.58,z,1,.54,.85);
   for(const i of [-1,1])strut(steel,[x-1+i*.36,5.39,z],[x-1+i*.14,4,z],.047);
   box(amber,x-1,4,z,.65,.46,.48)
 }
 for(const zone of plan.zones){
   x0=zone.x;z0=zone.z;y0=deckOffset;k=zone.width/39;
   // Flush drain grates beside the wash plant and the bagging bay.
   if(zone.id==='wash'||zone.id==='bags'){
     for(const x of [-13,3]){
       box(steel,x,.003,12.8,1.94,.006,.49);
       for(let i=0;i<15;i++)box(slate,x+(i-7)*.13,.012,12.8,.076,.012,.49)
     }
   }
   label(zone.label);
   if(zone.id==='wash'){
     for(const x of [-10.6,1.05]){
       drum(blue,x,1.62,-5.1,5.2,3.24);
       drum(light,x,3.27,-5.1,5.24,.16);
       drum(water,x,3.37,-5.1,4.98,.09);
       box(steel,x,3.72,-5.1,10.83,.25,1);
       drum(light,x,4,-5.1,.82,.56);
       for(const s of [-1,1])strut(amber,[x-5,4.32,-5.1+s*.5],[x+5,4.32,-5.1+s*.5],.07);
       for(const y of [.38,2.68])drum(light,x,y,-5.1,5.23,.1);
       strut(blue,[x,3.56,-.3],[x,3.56,4],.31);
       strut(blue,[x,3.56,4],[x,1.4,4],.31)
     }
     box(steel,-4,1,5,21,2,5.4);
     box(water,-4,2.02,5,20.6,.07,4.98);
     for(let j=-11;j<7;j+=4)box(concrete,j,2.09,5,.22,.23,5.3);
     for(const z of [-8,1.3]){
       drum(teal,12.4,3,z,3.82,6);
       for(const y of [.48,3.23,5.72])drum(light,12.4,y,z,3.86,.15);
       drum(light,12.4,6.08,z,3.78,.24);
       drum(steel,12.4,6.32,z,.87,.28)
     }
     strut(blue,[12.4,5.2,-8],[12.4,5.2,6],.28);
     strut(blue,[12.4,5.2,6],[5,2.3,6],.28)
   }else if(zone.id==='power'){
     for(const z of [-9.12,-2.39,4.36])solarRack(-5,z,23.6,5.95,3.25);
     for(let i=0;i<3;i++){
       const z=-9+i*6.34;
       box(steel,12.6,.27,z,8.4,.52,4.2);
       box(light,12.6,2.05,z,8.12,3.18,3.95);
       box(teal,12.6,3.53,z,8.21,.36,4.03);
       for(let j=0;j<6;j++){
         box(steel,9.56+j*1.2,2.13,z+1.99,.86,1.96,.12);
         for(let l=0;l<4;l++)box(slate,9.56+j*1.2,1.38+.45*l,z+2.07,.81,.21,.08)
       }
       for(const a of [-1,1])drum(slate,12.6+a*1.76,3.76,z,1.02,.18)
     }
   }else if(zone.id==='reef'){
     for(const u of [-8,8]){
       gantry(u,-2,15,18);
       for(let i=0;i<3;i++)for(let j=0;j<4;j++){
         const x=u-4.7+i*4.7,z=-9.3+j*4.72;
         box(slate,x,.125,z,3.95,.25,3.95);
         for(const [y,r] of [[.55,1.64],[2.78,.91]]){
           tool.rotation.set(Math.PI/2,0,0);place(ring,concrete,x,y,z,r,r,r)
         }
         for(let n=0;n<6;n++){
           const a=n*Math.PI/3;
           strut(concrete,[x+1.6*Math.cos(a),.56,z+1.6*Math.sin(a)],
              [x+.92*Math.cos(a+.22),2.74,z+.92*Math.sin(a+.22)],.237)
         }
       }
     }
   }else if(zone.id==='parts'){
     gantry(8,-2,15.5,18);
     for(let i=0;i<3;i++)for(let j=0;j<4;j++){
       const x=3.2+i*4.72,z=-9.12+j*4.67;
       box(steel,x,.18,z,4.22,.34,3.81);
       for(let n=0;n<5;n++){
         box(concrete,x,.52+n*.46,z,4,.34,3.72);
         for(const a of [-1,1])box(sand,x+a*1.38,.75+n*.46,z,.31,.12,3.52)
       }
     }
     for(const z of [-8,2]){
       box(concrete,-9,.19,z,13,.37,7);
       for(const u of [-14.5,-9,-3.5]){
         box(steel,u,2.24,z-1.95,.28,4.48,.28);
         strut(steel,[u,2.67,z-1.93],[u,4.34,z+.96],.14)
       }
       box(teal,-9,4.15,z+.11,12.64,.46,5.83,-.16);
       solarRack(-9,z,12.6,5.74,4.44);
       box(sand,-9,1.03,z,9.43,.23,1.23);
       for(const x of [-13,-5])box(steel,x,.72,z,.31,.69,1)
     }
   }else if(zone.id==='bags'){
     drum(light,-11,6,-5,3.3,5.4);
     drum(teal,-11,7,-5,3.35,1.18);
     drum(steel,-11,2.49,-5,3.28,1.71,hopper);
     for(const x of [-13.59,-8.41])for(const z of [-7.6,-2.4])box(steel,x,2.33,z,.3,4.65,.3);
     box(slate,-6,.89,-5,13,.36,2.07);
     for(let i=0;i<12;i++)box(light,-11+i*.92,1.09,-5,.42,.14,1.94);
     for(let i=0;i<3;i++)for(let j=0;j<4;j++){
       const x=3.2+i*5,z=-9+j*4.66;
       box(sand,x,.18,z,4,.36,3.85);
       for(let h=0;h<4;h++)for(const a of [-1,1])for(const b of [-1,0,1]){
         tool.rotation.set(0,0,0);place(sack,h%2?0xede1c8:0xcabc9e,x+a*.99,.62+.49*h,z+b*1.14,1.06,.35,.64)
       }
     }
     for(const x of [-13,-8,-3]){
       box(steel,x,.21,4,4.4,.43,5.4);
       for(let i=0;i<5;i++)box(sand,x,.61+i*.34,4,3.95,.3,5)
     }
   }else if(zone.id==='ballast'){
     gantry(0,-2,33.5,17.65);
     for(let j=0;j<3;j++)for(let i=0;i<6;i++){
       const x=-13+i*5.2,z=-8+j*6.15;
       box(steel,x,.17,z,4.74,.33,5.12);
       for(let h=0;h<2;h++){
         box(concrete,x,1.12+h*1.72,z,4.24,1.56,4.3);
         for(const a of [-1,1])box(slate,x+a*1.45,1.12+h*1.72,z,.18,1.58,4.36)
       }
       for(const a of [-1,1]){
         tool.rotation.set(0,0,0);place(ring,steel,x+a,3.66,z,.29,.27,.35)
       }
     }
   }
 }
 const material=new T.MeshStandardMaterial({roughness:.77,metalness:.09});
 for(const [geo,items] of sets){
   const mesh=new T.InstancedMesh(geo,material,items.length);
   items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
   mesh.castShadow=mesh.receiveShadow=true;root.add(mesh)
 }
 return {...plan,root}
}

export function solarCanopy(box,x,z,w,d,y,post=.41){
   const steel=0x21414b,light=0xe6ece7;
   for(const s of [-1,1])for(const q of [-1,1]){
     const h=y+q*.28;
     box(steel,x+s*w*post,h*.5,z+q*d*.31,.17,h,.17)
   }
   box(light,x,y,z,w,.17,d,-.16);
   const n=Math.round(w/1.8);
   for(let i=0;i<n;i++)for(const side of [-1,1])
     box(i%3===1?0x204473:0x173752,x+(i+.5)*w/n-w*.5,y+.13+side*.04*d,z+side*.245*d,w/n-.06,.1,d*.48,-.16)
 }
