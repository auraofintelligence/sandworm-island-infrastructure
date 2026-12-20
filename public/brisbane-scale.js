import {buildHead} from './cutterhead-model.js';
import {createWorker} from './mallon-crew.js';

// Front elevation in metres. All cutter axes are parallel, their gauge
// rings are coplanar and the reference worker stands on the same deck.
const stand=.10,height=1.75,person=4.80;
const fleet=[
  [4.5,-5.89,'rollerCross','Main line'],
  [4,-1.28,'radial','Main line'],
  [3,2.60,'slots','Local link'],
  [1.5,6.28,'compact','Services'],
  [1,7.91,'clusters','Services']
].map(([diameter,x,pattern,use])=>({diameter,x,pattern,use,area:Math.PI*diameter**2/4}));
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

// The same transform sets the camera frustum and the DOM leaders. Even
// the narrowest view gets the same pixels per metre for all five heads.
export function scaleFrame(width,heightPx){
  const foot=clamp(heightPx*.19,52,100);
  const type=clamp(Math.floor(width/44),11,16),badge=type+12;
  const deck=heightPx-foot-badge-11;
  const pixels=Math.min(width/17.85,(deck-badge-65)/(4.5+stand));
  const X=x=>width/2+x*pixels;
  const labels=fleet.map(({diameter,x})=>{
    const end=deck-(diameter+stand)*pixels;
    const w=Math.ceil(type*(Number.isInteger(diameter)?2.85:3.75)+6);
    return {x:clamp(X(x),w/2+4,width-w/2-4),y:end-badge-8,end,w}
  });
  // Short leaders on desktop. Lift the second smallest size on a phone
  // so both small cutters fit without changing their scale or spacing.
  for(let i=labels.length-2;i>=0;i--){
    const a=labels[i],b=labels[i+1];
    if(a.x+a.w/2+4>b.x-b.w/2)a.y=Math.min(a.y,b.y-badge-4)
  }
  return {foot,deck,pixels,type,badge,labels,worker:X(person)}
}

function workshop(T,scene){
  // Static workshop structure is instanced by material to keep the
  // number of drawing calls independent of the number of roof ribs.
  const unit=new T.BoxGeometry(),pose=new T.Object3D();
  const paint=new T.MeshStandardMaterial({roughness:.73,metalness:.19});
  const glow=new T.MeshBasicMaterial();
  const stock=new Map([[paint,[]],[glow,[]]]);
  const steel=0x29444d,trim=0x516872,shadow=0x112b35,amber=0xf0a728;
  function box(c,x,y,z,w,h,d,angle=0,m=paint){
    pose.position.set(x,y,z);pose.rotation.set(0,0,angle);
    pose.scale.set(w,h,d);pose.updateMatrix();
    stock.get(m).push([pose.matrix.clone(),c])
  }
  function panel(name,top,bottom,w,h,y,z){
    const g=new T.PlaneGeometry(w,h);
    const colors=[top,top,bottom,bottom].flatMap(c=>new T.Color(c).toArray());
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    const o=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true}));
    o.name=name;o.position.set(0,y,z);scene.add(o)
  }
  panel('Roof light',0x146782,0xece6c4,48,17,12,-10);
  panel('Corrugated workshop wall',0x4b646c,0x1c323a,40,6.2,3.1,-6.2);
  for(let i=-85;i<=85;i++)box(0x38525a,i*.2,3,-6.14,.024,6,.04);
  box(steel,0,.4,-6,38,.8,.14);
  box(trim,0,.77,-5.91,38,.08,.07);
  for(let k=0;k<3;k++)box(k===0?0xbf6143:trim,0,2.86+.16*k,-5.93,38,.06,.09);
  panel('High windows',0x93c5d4,0xfff4c9,38,2.76,7.04,-6);
  for(let i=-23;i<=23;i++)box(steel,i*.8,7.07,-5.91,.039,2.8,.06);
  for(const y of [5.7,7.06,8.4])box(steel,0,y,-5.8,38,.091,.16);
  for(let i=-3;i<=3;i++){
    const x=i*4.8+.82;
    box(shadow,x,4.36,-5.67,.31,8.72,.33);
    box(trim,x,4.36,-5.43,.17,8.72,.19);
    for(const sign of [-1,1])box(steel,x+sign*.61,7.67,-5.55,.12,2.18,.12,-sign*.72);
    for(let j=0;j<4;j++)box(j%2?shadow:amber,x,.33+.28*j,-5.29,.22,.28,.12);
    for(const y of [2.87,4.8,7.06])box(steel,x,y,-5.31,.35,.25,.1)
  }
  // Compact bridge crane, cable drum, hook block and runway.
  box(shadow,0,8.76,-5.4,38,.58,.75);
  box(trim,0,9.13,-5.38,38,.18,.87);
  box(steel,0,9.27,-5.4,38,.13,.97);
  box(0xa35316,0,6.20,-3.98,38,.68,.43);
  box(amber,0,6.27,-3.74,38,.46,.08);
  for(let i=-14;i<=14;i++)box(0xbc751e,1.22*i,6.27,-3.66,.05,.5,.09);
  box(0xffcc62,0,6.57,-3.66,38,.095,.19);
  box(0xf1ab2a,0,5.98,-3.66,38,.11,.2);
  const hook=5.88;
  for(const s of [-1,1]){
    box(shadow,hook+s*.47,6.73,-3.69,.44,.25,.43);
    box(shadow,hook+s*.15,5.02,-3.32,.029,2.1,.035)
  }
  box(steel,hook,6.13,-3.37,1.18,.75,.43);
  box(0x688285,hook,6.17,-3.09,.92,.38,.14);
  box(amber,hook,4.09,-3.32,.54,.48,.23);
  for(const x of [-.155,0,.155])box(shadow,hook+x,4.07,-3.19,.07,.37,.04,-.39);
  const steelHook=new T.Mesh(new T.TorusGeometry(.16,.044,10,28,4.9),paint);
  steelHook.name='Crane hook';steelHook.position.set(hook,3.68,-3.33);steelHook.rotation.z=1.15;
  scene.add(steelHook);
  for(const x of [-6.42,-1.9,2.65,8.03]){
    box(shadow,x,5.77,-4.2,1.86,.165,.42);
    box(0xffedbe,x,5.71,-3.97,1.58,.055,.06,0,glow)
  }
  // Plinth fascia and metre marks immediately below the common datum.
  panel('Loading dock',0x33454c,0x0c222b,48,6,-3,-.12);
  box(0x849197,0,-.066,.06,36,.132,.34);
  box(shadow,0,-.21,.04,36,.16,.31);
  for(let i=-80;i<=80;i++)box(i%5?trim:0xccd4c7,i*.2,-.15,.23,.02,i%5?.08:.19,.04);
  for(const {diameter:d,x} of fleet){
    const r=d/2;
    box(shadow,x,.046,0,r*1.47,.092,r*.5);
    for(const s of [-1,1]){
      const a=s*.46;
      const pad=stand+r*(1-Math.cos(a));
      box(steel,x+r*Math.sin(a),pad/2,-.1*r,.16*r,pad,.31*r);
      box(amber,x+(r+.028)*Math.sin(a),pad-.028*Math.cos(a),-.053*r,.22*r,.056,.37*r,a);
      box(trim,x+s*r*.61,.068,.11*r,.11*r,.10,.12*r)
    }
  }
  // Height is measured to the crown of the hard hat.
  const rule=person+.44;
  box(shadow,rule,height/2,0,.095,height,.08);
  for(let i=0;i<7;i++)box(i%2?0xf0bb44:0xf9fbf0,rule,.125+i*.25,.054,.079,.25,.039);
  for(const y of [.01,height-.01])box(0xeffff5,rule-.074,y,.085,.258,.02,.041,0,glow);
  const color=new T.Color();
  for(const [material,parts] of stock){
    const set=new T.InstancedMesh(unit,material,parts.length);
    parts.forEach(([m,c],i)=>{set.setMatrixAt(i,m);set.setColorAt(i,color.setHex(c))});
    set.name='Assembly bay';set.receiveShadow=true;scene.add(set)
  }
}

// Used by both the Brisbane line-up and the individual fleet portraits.
export function referenceWorker(T,x,look=-.39){
  const worker=createWorker(T,0xff8325,0);
  worker.pose({look});
  const hardHat=new T.MeshStandardMaterial({color:0xffdf70,roughness:.57});
  const cap=new T.Mesh(new T.SphereGeometry(.112,20,12,0,Math.PI*2,0,Math.PI/2),hardHat);
  const brim=new T.Mesh(new T.CylinderGeometry(.123,.123,.014,24),hardHat);
  cap.position.set(0,.166,0);cap.scale.z=1.13;
  brim.position.set(0,.166,.014);brim.scale.z=1.18;
  worker.root.getObjectByName('Head').add(cap,brim);
  const bounds=new T.Box3().setFromObject(worker.root,true);
  const scale=height/(bounds.max.y-bounds.min.y);
  worker.root.name='Worker · 1.75 m';
  worker.root.scale.setScalar(scale);
  worker.root.position.set(x,-bounds.min.y*scale,0);
  return worker.root
}

export function scaleScene(T){
  const scene=new T.Scene();
  scene.background=new T.Color(0x0a232c);
  workshop(T,scene);
  const worker=referenceWorker(T,person);
  scene.add(worker);
  const heads=fleet.map(({diameter,x,pattern})=>{
    const head=buildHead(T,pattern),r=diameter/2;
    head.scale.setScalar(r);head.position.set(x,r+stand,0);
    scene.add(head);return head
  });
  const glow=new T.MeshBasicMaterial({color:0xffce71});
  const highlight=new T.Mesh(new T.RingGeometry(1.01,1.035,120),glow);
  highlight.name='Selected cut';scene.add(highlight);
  function select(index){
    const h=heads[index];
    highlight.scale.copy(h.scale);
    highlight.position.copy(h.position);highlight.position.z=-.2*h.scale.z
  }
  select(0);
  scene.add(new T.HemisphereLight(0xf2fbff,0xd7b79e,1.66));
  const key=new T.DirectionalLight(0xfff0d6,2.58);
  key.position.set(-6,9,12);key.castShadow=true;
  key.shadow.mapSize.set(1536,1024);
  Object.assign(key.shadow.camera,{left:-11,right:11,top:9,bottom:-5,near:.5,far:34});
  key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.00018;key.shadow.normalBias=.006;
  const fill=new T.DirectionalLight(0xcfe6ff,1.3);
  fill.position.set(7,1,5);
  scene.add(key,fill);
  return {scene,heads,worker,select}
}


function release(scene){
  const items=new Set();
  scene?.traverse(o=>{
    if(o.isInstancedMesh)items.add(o);
    if(o.geometry)items.add(o.geometry);
    if(o.shadow)items.add(o.shadow);
    for(const mat of [].concat(o.material||[])){
      items.add(mat);
      for(const item of Object.values(mat))if(item?.isTexture)items.add(item)
    }
  });
  for(const resource of items)resource.dispose?.()
}

// No animation loop or extra WebGL context while the visitor is elsewhere.
export function showScale(host,signal){
  if(signal?.aborted)return;
  const T=window.THREE;
  if(!T)throw Error('Load Three.js before the scale comparison.');
  function node(parent,name,style,text){
    const el=document.createElement(name);
    el.style.cssText=style;
    if(text!==undefined)el.textContent=text;
    parent.append(el);return el
  }
  const wrap=node(host,'div','position:relative;display:block;width:100%;height:100%;isolation:isolate;overflow:hidden;background:#0a252b;color:#fffaf0;font:600 14px/1.2 "Segoe UI",system-ui,sans-serif');
  wrap.setAttribute('role','group');wrap.setAttribute('aria-label','Compare cutterhead diameters');
  const canvas=node(wrap,'canvas','position:absolute;inset:0;display:block;width:100%;height:100%;cursor:pointer');
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label','Five cutterheads on one scale, from 4.5 m to 1 m across. The worker is 1.75 m tall. Select a head to see how much ground it cuts.');
  const fmt=n=>Number(n.toFixed(2)).toLocaleString('en-AU');
  const chip='position:absolute;display:flex;align-items:center;justify-content:center;box-sizing:border-box;white-space:nowrap;border-radius:7px;color:#fffef5;line-height:1;font-family:inherit;font-weight:740;border:1px solid #d9fffa50;box-shadow:0 3px 10px #0010185c;';
  const button=(root,style,text,label)=>{
    const btn=node(root,'button','appearance:none;min-width:0;min-height:0;margin:0;padding:0;cursor:pointer;touch-action:manipulation;'+style,text);
    btn.type='button';btn.setAttribute('aria-label',label);return btn
  };
  const worker=node(wrap,'span',chip+'background:#08443e;color:#baffdf;transform:translateX(-50%);padding:0 7px','1.75 m tall');
  const pins=fleet.map(({diameter},index)=>{
    const leader=node(wrap,'span','position:absolute;width:1px;background:#fff4;pointer-events:none');
    const plate=button(wrap,chip+'transform:translateX(-50%);',diameter+' m','Compare the '+diameter+' metre cut');
    plate.onclick=()=>activate(index);
    plate.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      e.preventDefault();
      activate(e.key==='Home'?0:e.key==='End'?fleet.length-1:index+(e.key==='ArrowRight'?1:-1));
      pins[selected].plate.focus({preventScroll:true})
    };
    return {leader,plate}
  });
  const readout=node(wrap,'div','position:absolute;display:flex;align-items:center;justify-content:space-between;gap:4px;bottom:0;left:0;right:0;box-sizing:border-box;border-top:1px solid #96e4d636;background:#082a30f7');
  const metric=node(readout,'div','display:grid;gap:3px;text-align:left;font-variant-numeric:tabular-nums');
  metric.setAttribute('aria-live','polite');metric.setAttribute('aria-atomic','true');
  const title=node(metric,'strong','color:#ffcf7a;font-weight:780;letter-spacing:-.02em');
  const amount=node(metric,'span','color:#e3f3f3;font-weight:500');
  const buttons=node(readout,'div','display:flex;align-items:center;gap:6px');
  const arrows=[-1,1].map(direction=>{
    const btn=button(buttons,'display:grid;place-items:center;line-height:1;font-size:21px;border-radius:50%;border:1px solid #8edbcc78;background:#12434b;color:#b4f5e7',direction===1?'→':'←',direction===1?'Next diameter':'Previous diameter');
    btn.onclick=()=>activate(selected+direction);
    return btn
  });
  let selected=0,view,renderer,observer,layout,camera,closed=false;
  function activate(index){
    selected=(index+fleet.length)%fleet.length;
    const {diameter,use,area}=fleet[selected];
    title.textContent=diameter+' m cut · '+use;
    amount.textContent=fmt(area)+' m³ of ground per metre';
    pins.forEach(({plate,leader},i)=>{
      const on=i===selected;
      plate.setAttribute('aria-pressed',String(on));
      plate.style.background=on?'#ffce71':'#06262ded';
      plate.style.color=on?'#122b30':'#fffdf4';
      leader.style.background=on?'#ffce71':'#ebfffabf'
    });
    view.select(selected);
    if(layout)renderer.render(view.scene,camera)
  }
  function resize(){
    if(closed)return;
    const w=wrap.clientWidth||640,h=wrap.clientHeight||360;
    layout=scaleFrame(w,h);
    const {foot,deck,pixels,type,badge,labels}=layout;
    Object.assign(camera,{left:-w/(2*pixels),right:w/(2*pixels),top:deck/pixels,bottom:(deck-h)/pixels});
    camera.updateProjectionMatrix();
    const px=n=>n+'px';
    for(const [i,{plate,leader}] of pins.entries()){
      const a=labels[i];
      Object.assign(plate.style,{top:px(a.y),left:px(a.x),width:px(a.w),height:px(badge),fontSize:px(type)});
      Object.assign(leader.style,{top:px(a.y+badge),left:px(a.x),height:px(a.end-a.y-badge)})
    }
    Object.assign(worker.style,{left:px(layout.worker),top:px(deck+5),height:px(badge),fontSize:px(type)});
    Object.assign(readout.style,{height:px(foot),padding:'0 '+px(clamp(w*.035,9,26))});
    title.style.fontSize=px(clamp(Math.min(w/22,foot*.28),14,24));
    amount.style.fontSize=px(clamp(w/29,11,16));
    for(const btn of arrows)btn.style.height=btn.style.width=px(clamp(w*.09,34,46));
    renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1,Math.sqrt(1900000/(w*h))));
    renderer.setSize(w,h,false);
    renderer.render(view.scene,camera)
  }
  canvas.onclick=e=>{
    const rect=canvas.getBoundingClientRect();
    const x=(e.clientX-rect.left-rect.width/2)/layout.pixels;
    const y=(layout.deck-(e.clientY-rect.top))/layout.pixels;
    const hit=fleet.findIndex(f=>Math.hypot(f.x-x,f.diameter/2+stand-y)<=f.diameter/2+.12);
    if(hit!==-1)activate(hit)
  };
  function dispose(){
    if(closed)return;
    closed=true;
    signal?.removeEventListener('abort',dispose);
    observer?.disconnect();wrap.remove();
    release(view?.scene);renderer?.dispose();renderer?.forceContextLoss()
  }
  try{
    renderer=new T.WebGLRenderer({canvas,antialias:true});
    renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;
    renderer.shadowMap.needsUpdate=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
    camera=new T.OrthographicCamera(-1,1,1,-1,.1,60);
    camera.position.z=24;
    view=scaleScene(T);
    activate(0);resize();
    observer=new ResizeObserver(resize);observer.observe(wrap);
    signal?.addEventListener('abort',dispose,{once:true});
    return dispose
  }catch(error){dispose();throw error}
}
