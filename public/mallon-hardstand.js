// One continuous, unmarked working surface. Packing rectangles still describe
// clear access, but their internal boundaries aren't kerbs or painted roads.
const height=.347,step=1.25;
const unit=t=>Math.max(0,Math.min(1,t));
function frame({x,z,width,w,depth,d,angle=0}){
 const c=Math.cos(angle),s=Math.sin(angle),a=(width??w)/2,b=(depth??d)/2;
 const u=(X,Z)=>(X-x)*c-(Z-z)*s,v=(X,Z)=>(X-x)*s+(Z-z)*c;
 const distance=(X,Z)=>{
   const i=Math.abs(u(X,Z))-a,j=Math.abs(v(X,Z))-b;
   return i<=0||j<=0?Math.max(i,j):Math.sqrt(i*i+j*j)
 };
 return {distance,edges:[(X,Z)=>u(X,Z)-a,(X,Z)=>v(X,Z)-b,
   (X,Z)=>-u(X,Z)-a,(X,Z)=>-v(X,Z)-b]}
}

// Split only the edge cells. This preserves the actual rotated cut-outs,
// including the opening through the parts shed for the in-ground test.
function outside(poly,box){
 const pieces=[];
 for(const edge of box.edges){
   const inner=[],outer=[];
   let a=poly.at(-1),da=edge(...a);
   for(const b of poly){
     const db=edge(...b);
     if((da>0)!==(db>0)){
       const t=da/(da-db),cross=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
       inner.push(cross);outer.push(cross)
     }
     (db>0?outer:inner).push(b);
     a=b;da=db
   }
   if(outer.length>2)pieces.push(outer);
   if(inner.length<3)break;
   poly=inner
 }
 return pieces
}

// Aggregate grain in real-world UVs, with finer, lighter chips. Keep the
// byte array across re-plans but let each Three texture be disposed normally.
let aggregate;
function gravel(T){
 const size=256;
 if(!aggregate){
   aggregate=new Uint8Array(size*size*4);
   let seed=7501;
   for(let i=0;i<aggregate.length;i+=4){
     seed=(Math.imul(seed,1664525)+1013904223)>>>0;
     const n=seed>>>24,tone=n>248?255:155+n*.32;
     aggregate.set([tone,tone,tone,255],i)
   }
 }
 const map=new T.DataTexture(aggregate,size,size);
 map.wrapS=map.wrapT=T.RepeatWrapping;
 map.generateMipmaps=true;map.anisotropy=4;
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
 map.needsUpdate=true;
 return map
}

export function hardstand(T,plan,parcel,reserved){
 const {roads,zones,occupied,solar,trees}=plan;
 const work=occupied.filter(a=>a!==plan.garden&&a!==plan.office);
 const areas=work.map(a=>({...a,width:a.width+4.6,depth:a.depth+4.6}));
 if(zones.length){
   // Treat the six reuse pads and their aisles as a common working apron.
   // Keep the factory access and any clear approach to the property edge.
   const aisle=roads[1].depth;
   const x0=Math.min(...zones.map(r=>r.x-r.width/2))-aisle,x1=Math.max(...zones.map(r=>r.x+r.width/2))+aisle;
   const z0=Math.min(...zones.map(r=>r.z-r.depth/2))-aisle,z1=Math.max(...zones.map(r=>r.z+r.depth/2))+aisle;
   areas.push({x:(x0+x1)/2,z:(z0+z1)/2,width:x1-x0,depth:z1-z0});
   const gate=roads.at(-1);
   areas.push(roads[0]);
   // Suppress a spur that would run into an obstacle before the boundary.
   const end=gate.z+gate.depth/2;
   if(gate.z-gate.depth/2>=z1-.001&&!parcel.fits(gate.x,end+2,gate.width/2,2))areas.push(gate)
 }
 const shapes=areas.map(frame);
 function distance(x,z){
   let d=Infinity;
   for(const part of shapes){
     const n=part.distance(x,z);
     // Flare junctions, leaving the travel paths at their specified widths.
     const overlap=Math.max(0,1-Math.abs(n-d)/5);
     d=Math.min(n,d)-1.25*overlap*overlap
   }
   return d
 }
 const treesNear=trees.filter(([x,z,r])=>distance(x,z)<r*1.42+3)
   .map(([x,z,r])=>({x,z,w:2*r,d:2*r}));
 const avoid=[...occupied,...reserved,...solar,...treesNear].map(frame);
 const pads=zones.map(zone=>frame({...zone,width:zone.width*.92,depth:zone.depth*.86}));
 const points=[],colours=[],uv=[],indices=[],cache=new Map();
 const worn=new T.Color(0xa59e8d),grit=new T.Color(0xc4ad8e),pad=new T.Color(0xb8b8ae);
 const scratch=new T.Color();
 function vertex([x,z]){
   // Match the precision used by Three when two clipped edges meet.
   x=Math.fround(x);z=Math.fround(z);
   const key=x+','+z;
   if(cache.has(key))return cache.get(key);
   const d=distance(x,z),n=Math.sin(x*.27+Math.cos(z*.83))*Math.sin(z*.48+x*.45);
   const shoulder=unit((d+.64+n*.3)/1.6);
   const fall=unit((d-.14+n*.13)/.84);
   const y=height-(height-.018)*fall;
   const index=points.length/3;
   points.push(x,y-.36,z);
   uv.push(x/9,z/9);
   // Broken colour from sand dragged over the pad and compacted wheel paths.
   scratch.copy(worn);
   for(const p of pads){
     const blend=unit(1-p.distance(x,z)*.66);
     if(blend){scratch.lerp(pad,blend);break}
   }
   scratch.lerp(grit,shoulder);
   const stain=Math.sin(x*.65+z*.49)*Math.cos(z*.32-x*.07);
   const tone=.97+n*.073+stain*.075+.045*Math.sin(x*32.72-z*57.5);
   colours.push(scratch.r*tone,scratch.g*tone,scratch.b*tone);
   cache.set(key,index);
   return index
 }
 const radius=step*Math.SQRT1_2,half=step/2;
 const [cx,cz,w,d]=plan.bounds;
 for(let x=Math.ceil((cx-w/2)/step)*step;x<cx+w/2;x+=step){
   for(let z=Math.ceil((cz-d/2)/step)*step;z<cz+d/2;z+=step){
     if(distance(x,z)>radius+1||!parcel.fits(x,z,half,half))continue;
     let pieces=[[[x-half,z-half],[x-half,z+half],[x+half,z+half],[x+half,z-half]]];
     for(const box of avoid){
       const gap=box.distance(x,z);
       if(gap>=radius)continue;
       if(gap<=-radius){pieces=[];break}
       pieces=pieces.flatMap(poly=>outside(poly,box));
       if(!pieces.length)break
     }
     for(const poly of pieces){
       const ids=poly.map(vertex);
       for(let i=2;i<ids.length;i++){
         const a=ids[0]*3,b=ids[i-1]*3,c=ids[i]*3;
         const area=(points[c]-points[a])*(points[b+2]-points[a+2])-
           (points[b]-points[a])*(points[c+2]-points[a+2]);
         if(area>1e-8)indices.push(ids[0],ids[i-1],ids[i])
       }
     }
   }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colours,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setIndex(indices);geo.computeVertexNormals();
 const material=new T.MeshStandardMaterial({map:gravel(T),vertexColors:true,roughness:.98});
 const mesh=new T.Mesh(geo,material);
 mesh.name='Compacted hardstand and gravel shoulders';
 mesh.receiveShadow=true;
 return mesh
}

export const deckOffset=height-.36;
