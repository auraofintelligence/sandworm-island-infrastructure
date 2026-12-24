// Yard-space overlays. Keep the surveyed-image plane and the model in metres.
export function grounds(T,assembly,campus,launch,line,origin,south){
 const plot=campus.garden;
 const deck=new T.Group(),axis=new T.Group();assembly.add(deck,axis);
 const box=new T.BoxGeometry();
 function block(parent,c,x,y,z,w,h,d){
   const m=new T.Mesh(box,new T.MeshStandardMaterial({color:c}));
   m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m);m.receiveShadow=true
 }
 if(plot){
   deck.position.set(plot.x,0,plot.z);
   block(deck,0x697678,0,.05,0,plot.width,.10,plot.depth);
   for(const z of [-10.5,.5,10.5]){
     for(const side of [-1,1])block(deck,0xffd079,0,.105,z+side*3.27,32,.01,.14);
     block(deck,0x183e43,-16,.106,z,.6,.012,6.65)
   }
 }
 const {x,z,turn}=launch.mappedPad;
 const tangent=new T.Group();axis.add(tangent);
 tangent.position.set(x,.21,z);tangent.rotation.y=turn;
 // Render the same smoothed Dunwich path as Studio, distinct from the
 // straight launch corridor. The centreline stays fixed when the pad moves.
 const points=line.path.map(p=>new T.Vector3(p.x-origin[0],.2,p.z-origin[1]));
 const route=new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:0x58ffda}));
 route.renderOrder=3;axis.add(route);
 for(const side of [-1,1]){
   const verts=[-55,0,6.25*side,south?0:55,0,6.25*side];
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
   const line=new T.Line(geo,new T.LineDashedMaterial({color:0x64ffea,dashSize:3,gapSize:1.3}));
   line.computeLineDistances();line.renderOrder=3;tangent.add(line)
 }
 // Keep a visible footprint when the preview machine is held for a conflict.
 const selection=new T.Group();assembly.add(selection);selection.visible=false;
 const loop=new T.BufferGeometry().setFromPoints([
   [-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]
 ].map(([x,z])=>new T.Vector3(x,0,z)));
 const outlines=Array.from({length:2},()=>{
   const item=new T.LineLoop(loop,new T.LineBasicMaterial({depthTest:false}));
   item.renderOrder=8;selection.add(item);return item
 });
 const point=new T.Mesh(new T.RingGeometry(1,1.65,28),new T.MeshBasicMaterial({depthTest:false,side:T.DoubleSide}));
 point.rotation.x=-Math.PI/2;point.renderOrder=9;selection.add(point);
 function highlight(key,centre,blocked=false){
   selection.visible=!!key;
   if(!key)return;
   const rects=key==='launch'?launch.footprints:key==='hub'?campus.occupied.slice(0,2):[campus[key]];
   const colour=blocked?0xff5748:0xffee49;
   outlines.forEach((outline,i)=>{
     const rect=rects[i];outline.visible=!!rect;
     if(!rect)return;
     outline.material.color.setHex(colour);
     outline.scale.set(rect.width??rect.w,1,rect.depth??rect.d);
     outline.rotation.y=rect.angle??0;
     outline.position.set(rect.x,.45,rect.z)
   });
   point.material.color.setHex(colour);
   point.position.set(centre[0],.48,centre[1])
 }
 return {highlight,axis,deck,pad:plot&&{x:plot.x+4.1,y:.1,z:plot.z-10.5,turn:0,reverse:false}}
}

export function campusPins(T,focus){
 const box=document.getElementById('campusPins');
 let pins=[];
 function set(items){
   box.replaceChildren();box.hidden=!items.length;
   pins=items.map(([name,key,x,y,z])=>{
     const el=document.createElement('button');el.textContent=name;
     if(key==='routes'){el.className='transferPin';el.title='Compare station options'}
     el.onclick=()=>focus(key);box.append(el);
     return {el,key,p:new T.Vector3(x,y,z)}
   })
 }
 const v=new T.Vector3();
 // `covered` lists boxes on the picture that no pin may sit under, such as the key.
 function project(camera,top,bottom,covered=[]){
   // The pins share the picture's own box, which is only part of a phone's screen.
   const placed=covered.map(([l,t,r,b])=>({x:(l+r)/2,y:(t+b)/2,w:(r-l)/2,h:b-t})),width=box.clientWidth||innerWidth,height=box.clientHeight||innerHeight,most=placed.length+(width<500?7:99);
   const first=pins[0],second=pins[1];
   // Separate the two tags even where the station and shed nearly coincide.
   const shedAbove=first?.key!=='routes'||second?.key!=='shed'||
     v.copy(second.p).project(camera).y>=v.copy(first.p).project(camera).y;
   for(const {el,key,p} of pins){
     v.copy(p).project(camera);
     const x=(v.x+1)*width/2,y=(1-v.y)*height/2;
     el.hidden=false;
     const w=el.offsetWidth/2,h=el.offsetHeight;
     let below=key==='routes'?shedAbove:key==='shed'&&!shedAbove;
     const centre=()=>y+(below?1:-1)*(h/2+10);
     const clear=cy=>cy>=top+h/2&&cy<=height-bottom-h/2&&placed.length<most&&
       !placed.some(a=>Math.abs(x-a.x)<w+a.w+4&&Math.abs(cy-a.y)<(h+a.h)/2+5);
     if(!clear(centre()))below=!below;
     const cy=centre();
     el.classList.toggle('below',below);
     el.hidden=Math.abs(v.z)>1||x<w||x>width-w||!clear(cy);
     if(!el.hidden){
       el.style.left=x+'px';el.style.top=y+'px';placed.push({x,y:cy,w,h})
     }
   }
 }
 return {set,project}
}
