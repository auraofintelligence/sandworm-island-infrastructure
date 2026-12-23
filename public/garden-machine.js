import {buildHead} from './cutterhead-model.js';
import {train,bridgeExtra} from './cutterhead-train.js';
import {sectionLining} from './section-lining.js';
import {sectionBelts} from './section-belts.js';
import {track} from './section-path.js';
import {radiusMetres,firstRing,firstStop,ringOffset} from './section-cycle.js';

// A level, unladen exhibit. Keep the actual cutaway mechanisms and scale.
// Local −X looks out of the cutter, and the open side faces +Z.
export function parkedTBM(T,mode='tandem'){
 if(!['tandem','nested'].includes(mode))throw RangeError('Unknown thrust mechanism');
 const root=new T.Group(),axis=track(0).y;
 root.name=mode==='tandem'?'Tandem rings':'Telescopic';
 root.scale.setScalar(radiusMetres);
 const head=buildHead(T,'rollerCross'),body=train(T,head,{articulated:true});
 body.rotation.y=-Math.PI/2;
 body.position.copy(head.getWorldPosition(new T.Vector3())).negate();
 body.position.y+=axis;
 root.add(body);

 // Pose at the end of one straight advance for both variants. Keep the
 // full shoe extension, without adding a shuttle or any tunnel lining.
 const lining=sectionLining(T,mode);
 lining.update(firstStop,null,firstRing-1);
 const ring=lining.group.getObjectByName('Working ring');
 ring.scale.x=-1;
 ring.position.set(ringOffset,axis,0);
 root.add(ring);
 const belts=sectionBelts(T,track);
 belts.update(0,0);
 belts.group.scale.x=-1;
 root.add(belts.group);
 root.add(stand(T,axis));
 freeze(T,root);
 return root
}

// Exhibition bed in the same radius units as the train. The front saddles
// touch the two fixed annuli only. The moving guides stay completely clear.
function stand(T,axis){
 const base=new T.Group();
 base.name='Display bed';
 const dark=0x263846,steel=0x4a6474,silver=0xc6d1cf,ochre=0xf4a326,
   rubber=0x151c22,red=0xc5452a,concrete=0x828e90;
 const cube=new T.BoxGeometry(),peg=new T.CylinderGeometry(1,1,1,6);
 const material=new T.MeshStandardMaterial({metalness:.19,roughness:.64});
 const batches=new Map(),pose=new T.Object3D();
 function box(c,x,y,z,w,h,d,roll=0,g=cube){
   pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(roll,0,0);
   pose.updateMatrix();
   if(!batches.has(g))batches.set(g,[]);
   batches.get(g).push([pose.matrix.clone(),new T.Color(c)])
 }
 const pin=(x,y,z)=>box(silver,x,y,z,.017,.013,.017,0,peg);
 // Dark recessed joints between the concrete panels.
 const long=12.94+bridgeExtra,middle=6.15+bridgeExtra/2;
 box(dark,middle,.015,0,long,.03,2.46);
 for(let j=0;j<8;j++){
   const x=middle+long*((j+.5)/8-.5);
   box(concrete,x,.055,0,long/8-.006,.05,2.46);
   for(const k of [-1,1]){
     box(ochre,x,.081,1.158*k,long/8-.006,.002,.028);
     for(const f of [-1,1])box(silver,x+f*.71,.081,1.09*k,.11,.002,.021)
   }
 }
 for(const side of [-1,1]){
   const z=side*.427;
   box(dark,.845,.105,z,1.57,.05,.388);
   box(steel,.845,.153,z,1.51,.046,.234);
   for(const x of [.13,.705,.985,1.56])for(const k of [-1,1])pin(x,.1365,z+k*.153);
   for(const x of [.435,1.237]){
     // The cut side exposes the rim beneath the outside skin.
     const r=side<0?.991:.982,a=side*.434,c=Math.cos(a),s=Math.sin(a);
     const y=axis-(r+.024)*c,q=(r+.024)*s;
     box(rubber,x,axis-(r+.012)*c,(r+.012)*s,.074,.024,.15,-a);
     // Wedge runs from the horizontal runner up to the tilted contact pad.
     const l=q-.075*c,h=q+.075*c;
     const profile=new T.Shape([new T.Vector2(l,.208),new T.Vector2(h,.208),
       new T.Vector2(h,y+.075*s),new T.Vector2(l,y-.075*s)]);
     const support=new T.ExtrudeGeometry(profile,{depth:.092,bevelEnabled:false})
       .translate(0,0,-.046).rotateY(-Math.PI/2);
     box(red,x,0,0,1,1,1,0,support);
     box(steel,x,.192,z,.234,.032,.204);
     for(const f of [-1,1])pin(x+f*.086,.2145,z)
   }
 }
 // Full-length rail heads land exactly at the bottom of the gantry wheels
 // and the hoist feet. Shorter lower tracks pick up the receiving saddle.
 for(const [from,to,z,top,pairs] of [[3.945+bridgeExtra,12.52+bridgeExtra,.60,axis-.57,12],[3.45+bridgeExtra,3.935+bridgeExtra,.32,axis-.784,2]]){
   const mid=(from+to)/2,len=to-from;
   for(const side of [-1,1]){
     box(silver,mid,top-.009,side*z,len,.018,.083);
     box(steel,mid,top-.059,side*z,len,.082,.041);
     box(dark,mid,top-.111,side*z,len,.022,.097)
   }
   for(let i=0;i<pairs;i++){
     const x=from+len*(i+.5)/pairs;
     box(steel,x,top-.15,0,.098,.056,2*z+.19);
     for(const k of [-1,1]){
       box(dark,x,.092,k*z,.219,.024,.216);
       box(steel,x,(.104+top-.178)/2,k*z,.086,top-.282,.093);
       box(ochre,x,top-.146,k*(z+.096),.084,.032,.002);
       for(const f of [-1,1])pin(x+f*.079,.1105,k*z)
     }
   }
 }
 for(const [geo,items] of batches){
   const batch=new T.InstancedMesh(geo,material,items.length);
   items.forEach(([matrix,color],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,color)});
   base.add(batch)
 }
 return base
}

// A primitive's constructor parameters omit the baked rotations and offsets
// used by the cutaway. Persist its actual vertex buffers for ObjectLoader.
function freeze(T,root){
 const geometries=new Map();
 function visit(group){
   // The replay articulates every link separately. On a parked machine
   // we can draw repeated, unnamed parts in one pass per finish and shape.
   const sets=new Map();
   for(const o of group.children){
     if(!o.isMesh||o.isInstancedMesh||!o.visible||o.name||o.children.length)continue;
     const key=o.material.id+'/'+o.geometry.id;
     if(!sets.has(key))sets.set(key,[]);
     sets.get(key).push(o)
   }
   for(const parts of sets.values())if(parts.length>1){
     const set=new T.InstancedMesh(parts[0].geometry,parts[0].material,parts.length);
     parts.forEach((o,i)=>{o.updateMatrix();set.setMatrixAt(i,o.matrix);group.remove(o)});
     group.add(set)
   }
   for(const o of [...group.children]){
     if(!o.visible||o.isInstancedMesh&&!o.count){group.remove(o);continue}
     if(o.isMesh){
       const g=o.geometry;
       if(g.parameters){
         if(!geometries.has(g))geometries.set(g,new T.BufferGeometry().copy(g));
         o.geometry=geometries.get(g)
       }
       if(o.isInstancedMesh)for(const key of ['instanceMatrix','instanceColor']){
         const a=o[key];
         if(a&&a.count>o.count)o[key]=new T.InstancedBufferAttribute(a.array.slice(0,o.count*a.itemSize),a.itemSize)
       }
       o.frustumCulled=true;
       o.castShadow=o.receiveShadow=true
     }
     visit(o)
   }
 }
 visit(root);root.updateMatrixWorld(true)
}
