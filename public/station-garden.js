import {garden} from './station-trees.js';

// All coordinates in metres. The central hole is exactly the trial rectangle.
// The surroundings are a visual frame and are never counted as available land.
export function grounds(T,{width,depth}){
 const root=new T.Group(),x=width/2,z=depth/2,pi=Math.PI;
 root.name='Coastal promenade and native gardens';
 let seed=821;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const V=(...a)=>new T.Vector3(...a);
 const mat=(color,more={})=>new T.MeshStandardMaterial({color,roughness:.82,...more});
 function solid(g,m,name){
   const o=new T.Mesh(g,m);
   o.name=name;o.castShadow=o.receiveShadow=true;
   root.add(o);return o
 }
 function rectangle(a,b,w,h,r){
   const l=a-w/2,t=b-h/2,u=l+w,v=t+h;
   const s=new T.Shape();
   s.moveTo(l+r,t);s.lineTo(u-r,t);
   s.absarc(u-r,t+r,r,-pi/2,0);
   s.lineTo(u,v-r);s.absarc(u-r,v-r,r,0,pi/2);
   s.lineTo(l+r,v);s.absarc(l+r,v-r,r,pi/2,pi);
   s.lineTo(l,t+r);s.absarc(l+r,t+r,r,pi,pi*1.5);
   return s
 }
 function border(offset){
   const s=rectangle(0,1,width+11-2*offset,depth+10-2*offset,3.4-offset);
   const hole=new T.Path();
   hole.moveTo(-x,-z);hole.lineTo(-x,z);hole.lineTo(x,z);hole.lineTo(x,-z);hole.closePath();
   s.holes.push(hole);
   return s
 }
 function layer(s,y,h,m,name){
   const g=h?new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:10}):new T.ShapeGeometry(s,10);
   return solid(g.rotateX(-pi/2).translate(0,y,0),m,name)
 }
 // Randomised half-bond sandstone paving. Repeat in world metres so changing
 // the plot size preserves the scale of individual pavers.
 function paving(){
   if(typeof document==='undefined')return mat(0xd9c9ad);
   const c=document.createElement('canvas');c.width=c.height=512;
   const g=c.getContext('2d');
   g.fillStyle='#a9a08c';g.fillRect(0,0,512,512);
   const blocks=['#decfb5','#e0d0b7','#e1d3bc','#dbcbb4','#d7c5ab','#dacbb5'];
   for(let i=0;i<16;i++)for(let j=-1;j<8;j++){
     const a=64*j+32*(i%2),b=i*32;
     g.fillStyle=blocks[Math.floor(random()*blocks.length)];
     g.fillRect(a,b,63,31);
     g.fillStyle='#fff6db69';g.fillRect(a,b,63,1)
   }
   const img=g.getImageData(0,0,512,512);
   for(let i=0;i<img.data.length;i+=4){
     const n=(random()+random()-1)*13;
     for(let j=0;j<3;j++)img.data[i+j]+=n
   }
   g.putImageData(img,0,0);
   const map=new T.CanvasTexture(c);
   map.wrapS=map.wrapT=T.RepeatWrapping;
   map.repeat.set(.2,.2);map.anisotropy=4;map.colorSpace=T.SRGBColorSpace;
   return mat(0xffffff,{map})
 }
 layer(border(.27),-.6,.29,mat(0x8b7563),'Recessed sandstone plinth');
 layer(border(.11),-.31,.12,mat(0xb29674),'Sandstone course');
 layer(border(0),-.19,.16,mat(0xeee0c7),'Pale coastal kerb');
 layer(border(.21),-.03,.03,paving(),'Stone promenade');

 // Keep small decorative parts in shared, colour-instanced batches.
 const cube=new T.BoxGeometry(),pipe=new T.CylinderGeometry(1,1,1,10);
 const rock=new T.DodecahedronGeometry(1),tyre=new T.TorusGeometry(.33,.024,7,32);
 const rim=new T.TorusGeometry(.301,.011,5,32);
 const batches=new Map(),metal=0x3b4944,brass=0xbe9364,rubber=0x282c2b;
 function stamp(g,col,pos,scale,q){
   let list=batches.get(g);
   if(!list)batches.set(g,list=[]);
   list.push([new T.Matrix4().compose(pos,q||new T.Quaternion(),scale),new T.Color(col)])
 }
 const box=(x,y,z,w,h,d,c)=>stamp(cube,c,V(x,y,z),V(w,h,d));
 function bar(a,b,r,c){
   const p=V(...a),v=V(...b).sub(p);
   stamp(pipe,c,p.addScaledVector(v,.5),V(r,v.length(),r),new T.Quaternion().setFromUnitVectors(V(0,1,0),v.normalize()))
 }
 const glow=new T.MeshBasicMaterial({color:0xffdb9d});
 function beacon(a,b){
   bar([a,0,b],[a,.68,b],.067,metal);
   bar([a,.85,b],[a,.91,b],.083,metal);
   bar([a,.64,b],[a,.69,b],.08,brass);
   solid(new T.CylinderGeometry(.069,.069,.17,12).translate(a,.77,b),glow,'Amber pathway light')
 }
 function seat(a,b,side){
   for(const n of [-.8,.8]){
     box(a,.2,b+n,.48,.4,.115,metal);
     box(a+side*.24,.57,b+n,.05,.62,.05,metal)
   }
   for(let i=0;i<6;i++)box(a+(i-2.5)*.097,.455,b,.087,.083,2.22,i%2?0xbb773e:0xcd894a);
   for(let i=0;i<3;i++)box(a+side*.2,.59+i*.104,b,.07,.094,2.22,i%2?0xc78044:0xad6c37);
   for(const n of [-.98,.98]){
     box(a,.58,b+n,.45,.045,.052,brass);
     box(a-side*.2,.5,b+n,.04,.16,.04,metal)
   }
 }
 function cycle(a,b,c,flip){
   const p=(dx,y,dz=0)=>[a+dx*flip,y,b+dz];
   for(const i of [-.56,.56]){
     stamp(tyre,rubber,V(...p(i,.355)),V(1,1,1));
     stamp(rim,brass,V(...p(i,.355)),V(1,1,1));
     for(let j=0;j<8;j++)bar(p(i,.355),p(i+.301*Math.cos(j*pi/4),.355+.301*Math.sin(j*pi/4)),.0055,0x808981)
   }
   const hub=p(-.56,.355),crank=p(-.11,.32),saddle=p(-.25,.89),head=p(.34,.89);
   for(const [u,v] of [[hub,crank],[hub,saddle],[saddle,head],[head,crank],[saddle,crank],[head,p(.56,.355)]]){
     bar(u,v,.025,c)
   }
   bar(saddle,p(-.29,1),.019,metal);box(...p(-.29,1),.25,.064,.136,rubber);
   bar(head,p(.31,1.08),.02,metal);bar(p(.31,1.08,-.29),p(.31,1.08,.29),.024,metal);
   bar(p(-.11,.32,-.1),p(-.11,.32,.1),.068,metal);
   for(const i of [-1,1]){
     bar(p(-.11,.32,i*.1),p(-.11,.32+.138*i,i*.1),.013,brass);
     box(...p(-.11,.32+.138*i,i*.136),.112,.026,.083,rubber)
   }
 }
 // The full width of the entrance stays clear, including on the smallest lot.
 for(let i=0;i<3;i++){
   const a=-x-2.64,b=z-.65+i*.86;
   for(const s of [-1,1])bar([a+s*.4,0,b],[a+s*.4,.72,b],.026,metal);
   bar([a-.4,.72,b],[a+.4,.72,b],.026,metal);
   if(i!==1)cycle(a,b+.145,i===0?0xf1af36:0x038381,i===0?1:-1)
 }
 for(const s of [-1,1]){
   seat(s*(x+1.08),z-3.1,s);
   beacon(s*(x+1.08),z-1.42);
   beacon(s*(x+1.08),-z+1.6);
 }
 for(let k=0;k<2;k++)box(0,.009,z+3.09+k*.16,width+3,.012,.062,k?0x958267:0xbba07f);
 const greens=new T.Group();
 root.add(greens);
 const plant=typeof document!=='undefined'?garden(T,greens,865):null;
 const gravel=mat(0x867959),edge=mat(0xbba78a);
 function verge(a,b,w,h,alongX){
   const r=Math.min(w,h)/2-.02;
   layer(rectangle(a,-b,w,h,r),.005,.09,edge,'Stone garden edging');
   layer(rectangle(a,-b,w-.245,h-.245,r-.1225),.095,.016,gravel,'Garden loam');
   const length=Math.max(w,h)-2*r,n=Math.ceil(length/2.15);
   for(let j=0;j<=n;j++){
     const offset=length*(j/n-.5),u=a+(alongX?offset:0),v=b+(alongX?0:offset);
     const rx=r*(.66+.24*random()),rz=r*(.67+.22*random());
     plant?.bed(u,v,rx,rz);
     for(let k=0;k<3;k++){
       const alpha=(random()+k)*2*pi/3,R=r*(.23+random()*.38),size=.155+random()*.34;
       const q=new T.Quaternion().setFromEuler(new T.Euler(.4*random(),pi*random(),random()*.23));
       stamp(rock,[0xb4a796,0xd2c6af,0x8f887a][k],V(u+Math.sin(alpha)*R,.12,v+Math.cos(alpha)*R),V(size,size*.71,size*.88),q)
     }
   }
 }
 // Different planting densities on each edge leave the entry and approach
 // visible. The diagonal view looks past low foliage on the right.
 for(const side of [-1,1]){
   const a=side*(x+3.54);
   verge(a,-1.1,2.84,depth-1.9,false);
   verge(side*(width*.265),-z-3.02,width*.455+2.7,3.52,true);
   for(let j=0;j<Math.ceil(depth/11);j++){
     const t=(j+.57)/Math.ceil(depth/11);
     if(side===1&&t>.3)continue;
     plant?.gum(a,-z+.5+(depth-3.4)*t,side===1?4.6:5.7+random()*.86)
   }
   const count=Math.ceil(width/22);
   for(let i=0;i<count;i++){
     const u=(i+.65)/count*x*side;
     plant?.gum(u,-z-3.25,5.25+random()*2.25)
   }
 }
 verge(x+3.25,z+1.5,2.61,3.19,false);
 plant?.finish();
 greens.position.y=.094;
 // Keep overhanging foliage outside the editable plot, including on tall
 // gum trees. Bend just the outer extremities towards the verge.
 for(const o of greens.children){
   const pos=o.geometry.attributes.position;
   for(let i=0;i<pos.count;i++){
     let a=pos.getX(i),b=pos.getZ(i);
     const dx=Math.abs(a)-x,dz=Math.abs(b)-z;
     if(Math.max(dx,dz)>=.4)continue;
     if(dx>dz)pos.setX(i,Math.sign(a)*(x+.4*Math.exp((dx-.4)*2.5)));
     else pos.setZ(i,Math.sign(b)*(z+.4*Math.exp((dz-.4)*2.5)))
   }
 }
 const material=mat(0xffffff);
 for(const [g,items] of batches){
   const mesh=new T.InstancedMesh(g,material,items.length);
   mesh.castShadow=mesh.receiveShadow=true;
   mesh.name='Promenade furniture';
   mesh.userData.dynamic=true;
   items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
   root.add(mesh)
 }
 return root
}
