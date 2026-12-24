// Amity in 3D for any year since 1886, and the original maps and photos lying in
// the same place. The shoreline moves smoothly between the traced years. Lots and
// streets that have gone stay as pink outlines on the water, like the pink on the
// 1953 plan. amity-history.js has the lines, the years and the words.
// Metres: x east, y above mean sea level, z south.
import {frame,stops,years,originals,fieldOf,shoreOf,survey,level,channel,trees,sketched,roofs,lots,later,streets,roads,jetties,ramp,track,historyPose,smooth,lineColours} from './amity-history.js'

const {PI,cos,sin,hypot,atan2,sqrt,max,min,abs,floor,round,ceil}=Math
const mix=(a,b,t)=>a+(b-a)*t,vary=(a,b)=>{const v=sin(a*12.9898+b*78.233)*43758.5453;return v-floor(v)}
const south=frame.north+frame.size,east=frame.west+frame.size,base=-30
// The originals lie flat above the tallest trees.
export const desk=34
// Each roof shows from the first photo it is in. The 1994 photo is coarse, and the
// 1980 map shows the town was there, so its houses stand from 1979.
export const born=first=>first===1994?3:years.indexOf(first)

// The races ran on a salt flat, so the track sits on pale open ground with no
// trees. 1 is on the rail, less is inside it.
export const onTrack=(x,z)=>{const a=x-track.x,b=z-track.z,c=cos(track.turn),s=sin(track.turn);return hypot((a*c+b*s)/track.long,(b*c-a*s)/track.wide)}

export function createHistory(T,{detail=1,online=true,limit=4096,mode='land',lines=true,redraw=()=>{}}={}){
 const phone=detail<1,page=typeof document!=='undefined',scene=new T.Group(),land=new T.Group(),table=new T.Group()
 scene.name='Amity through time';land.name='Amity in 3D';table.name='The originals';scene.add(land,table)
 const trash=[],keep=t=>{trash.push(t);return t}
 // --- The shore for every year, on one grid ------------------------------------------------
 const n=phone?231:385,step=frame.size/(n-1),count=n*n,fields=years.map(y=>fieldOf(y,n))
 const shore=new Float32Array(count),high=new Float32Array(count),ground=new Float32Array(count),deep=new Float32Array(n),moving=[]
 for(let i=0;i<n;i++)deep[i]=channel(frame.west+i*step)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=j*n+i;high[k]=survey(frame.west+i*step,frame.north+j*step)
  let lo=Infinity,hi=-Infinity;for(const f of fields){lo=min(lo,f[k]);hi=max(hi,f[k])}
  if(!(lo>=27||hi<=-149.9))moving.push(k)
  shore[k]=fields[0][k];ground[k]=level(shore[k],high[k],deep[i])
 }
 const cellOf=(x,z)=>min(n-1,max(0,round((z-frame.north)/step)))*n+min(n-1,max(0,round((x-frame.west)/step)))
 const pick=(list,x,z)=>{const u=min(n-1.001,max(0,(x-frame.west)/step)),v=min(n-1.001,max(0,(z-frame.north)/step)),i=floor(u),j=floor(v),f=u-i,g=v-j,k=j*n+i;return (list[k]*(1-f)+list[k+1]*f)*(1-g)+(list[k+n]*(1-f)+list[k+n+1]*f)*g}
 const heightAt=(x,z)=>pick(ground,x,z),surfaceAt=(x,z)=>max(0,heightAt(x,z))
 // --- Pictures painted in the browser ----------------------------------------------------------
 const canvas=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c}
 // Lot lines in red, lots in green and streets in blue. The shaders turn these
 // into pegged-out land, or into pink on the water once the land has gone.
 const marks=page&&(()=>{
  const w=2048,k=w/frame.size,c=canvas(w),g=c.getContext('2d'),at=(x,z)=>[(x-frame.west)*k,(z-frame.north)*k]
  g.fillStyle='#000';g.fillRect(0,0,w,w);g.globalCompositeOperation='lighter';g.lineJoin='round'
  g.strokeStyle='#00f';g.lineWidth=13*k;for(const [,line] of streets){g.beginPath();for(const p of line)g.lineTo(...at(...p));g.stroke()}
  for(const [,,q] of lots){g.beginPath();for(let i=0;i<q.length;i+=2)g.lineTo(...at(q[i],q[i+1]));g.closePath();g.fillStyle='#0f0';g.fill()}
  g.globalCompositeOperation='lighten';g.strokeStyle='#f00';g.lineWidth=2.5*k
  for(const [,,q] of lots){g.beginPath();for(let i=0;i<q.length;i+=2)g.lineTo(...at(q[i],q[i+1]));g.closePath();g.stroke()}
  const t=keep(new T.CanvasTexture(c));t.anisotropy=8;return t
 })()
 // The blocks behind the first town: lots on the 1953 plan in red, lots new on the
 // 1980 map in green and the roads between them in blue.
 const newer=page&&(()=>{
  const w=phone?1536:2048,k=w/frame.size,c=canvas(w),g=c.getContext('2d'),path=(p,shut)=>{g.beginPath();for(const [x,z] of p)g.lineTo((x-frame.west)*k,(z-frame.north)*k);if(shut)g.closePath();g.stroke()}
  g.fillStyle='#000';g.fillRect(0,0,w,w);g.globalCompositeOperation='lighten';g.lineJoin=g.lineCap='round'
  g.strokeStyle='#00f';g.lineWidth=8*k;for(const r of roads.slice(1))path(r)
  g.strokeStyle='#f00';g.lineWidth=7*k;path(roads[0]);g.lineWidth=2.2*k
  for(const [when,q] of later){g.strokeStyle=when===2?'#f00':'#0f0';path(Array.from({length:q.length/2},(_,i)=>[q[i*2]/2,q[i*2+1]/2]),true)}
  const t=keep(new T.CanvasTexture(c));t.anisotropy=8;return t
 })()
 // Bush, swamp and dune before there were photos, coloured by the height survey.
 const wild=page&&(()=>{
  const w=phone?512:860,c=canvas(w),g=c.getContext('2d'),d=g.createImageData(w,w)
  const node=(a,b)=>vary(a,b),soft=(x,y)=>{const i=floor(x),j=floor(y),f=x-i,h=y-j,u=f*f*(3-2*f),v=h*h*(3-2*h);return mix(mix(node(i,j),node(i+1,j),u),mix(node(i,j+1),node(i+1,j+1),u),v)}
  const tone=[[86,97,66],[106,118,72],[128,132,86],[168,158,112]]
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){
   const X=frame.west+(x+.5)/w*frame.size,Z=frame.north+(y+.5)/w*frame.size,h=survey(X,Z)+(soft(X/38,Z/38)-.5)*2.2,q=min(2.999,max(0,(h-1.2)/1.9)),a=floor(q),f=q-a,p=soft(X/90+7,Z/90)*.6+soft(X/21,Z/21+5)*.4,s=.84+.3*soft(X/9,Z/9)+(vary(x,y)-.5)*.16,i=(y*w+x)*4,brown=smooth(.52,.74,p)*.55,salt=smooth(1.6,1.1,onTrack(X,Z))*.8
   for(let m=0;m<3;m++)d.data[i+m]=mix(mix(mix(tone[a][m],tone[a+1][m],f),[126,111,82][m],brown),[186,172,134][m],salt)*s
   d.data[i+3]=255
  }
  g.putImageData(d,0,0);const t=keep(new T.CanvasTexture(c));t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
 })()
 const ripples=page&&(()=>{
  const w=256,c=canvas(w),g=c.getContext('2d'),d=g.createImageData(w,w),wave=Array.from({length:18},(_,i)=>{const a=(vary(i,1)-.5)*1.9+.7,f=4+vary(i,2)*15;return [round(cos(a)*f),round(sin(a)*f),1/f**.55,vary(i,3)*6.28]})
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){let u=0,v=0;for(const [p,q,h,o] of wave){const k=cos((x*p+y*q)*2*PI/w+o)*h;u+=k*p/14;v+=k*q/14}const i=(y*w+x)*4;d.data[i]=128+u*30;d.data[i+1]=128+v*30;d.data[i+2]=246;d.data[i+3]=255}
  g.putImageData(d,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(frame.size/60,frame.size/60);t.anisotropy=8;return t
 })()
 const blank=keep(new T.DataTexture(new Uint8Array([120,128,92,255]),1,1));blank.colorSpace=T.SRGBColorSpace;blank.needsUpdate=true
 const u={wild:{value:wild||blank},marks:{value:marks||blank},later:{value:newer||blank},since:{value:new T.Vector2(0,0)},shotA:{value:blank},shotB:{value:blank},hasA:{value:0},hasB:{value:0},blend:{value:0},ghosts:{value:1},fresh:{value:0}}
 const shots='uniform sampler2D shotA,shotB;uniform float hasA,hasB,blend;vec4 shot(vec2 at){float a=hasA*(1.-blend),b=hasB*blend,p=a+b;return vec4((texture2D(shotA,at).rgb*a+texture2D(shotB,at).rgb*b)/max(p,.001),p);}\n'
 // --- Ground and sea ---------------------------------------------------------------------------
 const P=new Float32Array(count*3),N=new Float32Array(count*3),U=new Float32Array(count*2),index=new Uint32Array((n-1)**2*6)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i;P.set([frame.west+i*step,ground[k],frame.north+j*step],k*3);U.set([i/(n-1),1-j/(n-1)],k*2)}
 for(let j=0,q=0;j<n-1;j++)for(let i=0;i<n-1;i++){const k=j*n+i;index.set([k,k+n,k+1,k+1,k+n,k+n+1],q);q+=6}
 const sheet=new T.BufferGeometry(),water=new T.BufferGeometry(),shoreline=new T.BufferAttribute(shore,1),uvs=new T.BufferAttribute(U,2),order=new T.BufferAttribute(index,1),first=new T.BufferAttribute(fields[0],1)
 sheet.setAttribute('position',new T.BufferAttribute(P,3));sheet.setAttribute('normal',new T.BufferAttribute(N,3))
 for(const g of [sheet,water]){g.setAttribute('uv',uvs);g.setAttribute('shore',shoreline);g.setAttribute('early',first);g.setIndex(order)}
 // Water is only drawn where the sea has been in at least one year.
 {const wetEver=new Uint8Array(count);for(const f of fields)for(let k=0;k<count;k++)if(f[k]<4)wetEver[k]=1
  const list=[];for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const k=j*n+i;if(wetEver[k]||wetEver[k+1]||wetEver[k+n]||wetEver[k+n+1])list.push(k,k+n,k+1,k+1,k+n,k+n+1)}
  water.setIndex(new T.BufferAttribute(new Uint32Array(list),1))}
 water.setAttribute('position',new T.BufferAttribute(P.map((v,i)=>i%3===1?0:v),3));water.setAttribute('normal',new T.BufferAttribute(new Float32Array(count*3).map((_,i)=>i%3===1?1:0),3))
 const slope=k=>{const i=k%n,j=(k-i)/n,a=(ground[k+(i<n-1?1:0)]-ground[k-(i?1:0)])/(step*((i<n-1)+(i>0))),b=(ground[k+(j<n-1?n:0)]-ground[k-(j?n:0)])/(step*((j<n-1)+(j>0))),l=1/sqrt(a*a+b*b+1);N[k*3]=-a*l;N[k*3+1]=l;N[k*3+2]=-b*l}
 for(let k=0;k<count;k++)slope(k)
 const reading=(s,extra='')=>{
  Object.assign(s.uniforms,u)
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float shore,early;varying float vShore,vEarly;varying vec2 vAt;varying float vEast;').replace('#include <begin_vertex>','#include <begin_vertex>\nvShore=shore;vEarly=early;vAt=uv;vEast=position.x;')
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vShore,vEarly,vEast;varying vec2 vAt;uniform sampler2D wild,marks,later;uniform vec2 since;uniform float ghosts,fresh;\n'+shots+extra)
 }
 const skin=new T.MeshStandardMaterial({color:0xffffff,roughness:1})
 skin.onBeforeCompile=s=>{reading(s);s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
  vec3 wildest=texture2D(wild,vAt).rgb;vec4 mark=texture2D(marks,vAt),seen=shot(vAt);float grit=dot(wildest,vec3(1.))*9.;
  vec3 sand=vec3(.72,.59,.36)*(.86+grit*.06);
  vec3 painted=mix(wildest,sand,smoothstep(25.,8.,vShore+grit*1.6-3.));
  painted=mix(painted,vec3(.58,.48,.31),mark.b*.8);painted=mix(painted,vec3(.84,.8,.62),mark.r*.62);
  vec3 more=texture2D(later,vAt).rgb;painted=mix(painted,vec3(.6,.5,.33),more.b*since.y*.85);painted=mix(painted,vec3(.84,.8,.62),max(more.r*since.x,more.g*since.y)*.62);
  // Where the beach has moved since the photo, lay today's sand over it.
  seen.rgb=mix(seen.rgb,sand*1.12,fresh*smoothstep(-700.,-650.,vEast)*smoothstep(27.,13.,vShore+grit*1.6-3.));
  vec3 dry=mix(painted,seen.rgb,seen.a*smoothstep(-1.,3.,vShore));
  diffuseColor.rgb=mix(dry,sand*mix(.86,.34,smoothstep(0.,-60.,vShore)),smoothstep(1.,-2.,vShore));`)}
 skin.customProgramCacheKey=()=>'history-ground'
 const surface=new T.Mesh(sheet,skin);surface.receiveShadow=true;surface.name='Ground';surface.frustumCulled=false;land.add(surface)
 const wet=new T.MeshStandardMaterial({color:0xffffff,roughness:.42,metalness:.02,transparent:true,depthWrite:false});if(ripples){wet.normalMap=ripples;wet.normalScale=new T.Vector2(.24,.24)}
 wet.onBeforeCompile=s=>{reading(s);s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
  if(vShore>2.)discard;
  float run=smoothstep(-420.,-900.,vEast),far=1.-exp(vShore/(74.-44.*run)),chop=texture2D(marks,vAt*0.).r;
  vec3 hue=mix(vec3(.30,.60,.52),mix(vec3(.03,.27,.29),vec3(.004,.085,.12),run),far);
  vec4 mark=texture2D(marks,vAt);float lost=smoothstep(0.,6.,vEarly)*ghosts;
  hue=mix(hue,vec3(.95,.23,.19),lost*(.3+.14*mark.g));hue=mix(hue,vec3(1.,.62,.52),lost*(mark.r*.85+mark.b*.16));
  diffuseColor.rgb=hue;diffuseColor.a=max(smoothstep(1.5,-17.,vShore)*.97,lost*mark.r*.8*smoothstep(1.,-3.,vShore));`)
  .replace('#include <opaque_fragment>',`
  float ruffle=(normal.x+normal.y)*7.;
  float foam=smoothstep(-6.5,-1.2,vShore+ruffle*2.)*smoothstep(1.6,.2,vShore)*(1.-.72*smoothstep(-420.,-900.,vEast));
  float surf=(1.-smoothstep(-420.,-900.,vEast))*smoothstep(3.2,0.,abs(vShore+17.+ruffle*3.))*.5;
  outgoingLight=mix(outgoingLight,vec3(.88,.95,.93),clamp(foam*.8+surf,0.,.9));diffuseColor.a=max(diffuseColor.a,clamp(foam*.85+surf*.5,0.,1.));
  #include <opaque_fragment>`)}
 wet.customProgramCacheKey=()=>'history-sea'
 const sea=new T.Mesh(water,wet);sea.receiveShadow=true;sea.name='Sea';sea.frustumCulled=false;sea.renderOrder=3;land.add(sea)
 // Sides of the block, so you can see how deep the channel runs beside the town.
 const rim=[];for(let i=0;i<n;i++)rim.push(i);for(let j=1;j<n;j++)rim.push(j*n+n-1);for(let i=n-2;i>=0;i--)rim.push((n-1)*n+i);for(let j=n-2;j>=0;j--)rim.push(j*n)
 const wall=(top,low,name,material)=>{
  const m=rim.length,p=new Float32Array(m*6),c=new Float32Array(m*6),ix=[],g=new T.BufferGeometry(),q=new T.Color()
  rim.forEach((k,i)=>{for(const e of [0,1]){p[(i*2+e)*3]=P[k*3];p[(i*2+e)*3+2]=P[k*3+2]}if(i)ix.push(i*2-2,i*2-1,i*2,i*2,i*2-1,i*2+1)})
  for(let i=0;i<m;i++)for(const [e,tone] of [[0,top],[1,low]]){q.set(tone);c.set([q.r,q.g,q.b],(i*2+e)*3)}
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setIndex(ix)
  const o=new T.Mesh(g,material);o.name=name;o.frustumCulled=false;land.add(o);return p
 }
 const earth=wall(0xc2a470,0x57462f,'Sand below',new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})),tank=wall(0x2f9298,0x0c3f4b,'Water side',new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.8,depthWrite:false}))
 const sides=()=>{rim.forEach((k,i)=>{const y=ground[k];earth[i*6+1]=y;earth[i*6+4]=base;tank[i*6+1]=y<0?0:y;tank[i*6+4]=min(y,0)});for(const name of ['Sand below','Water side'])land.getObjectByName(name).geometry.attributes.position.needsUpdate=true}
 // --- Trees ------------------------------------------------------------------------------------------
 const crown=(()=>{
  const g=new T.IcosahedronGeometry(1,1),p=g.attributes.position,list=[],tint=[]
  for(let i=0;i<p.count;i+=3){if((p.getY(i)+p.getY(i+1)+p.getY(i+2))/3<-.42)continue
   for(let k=i;k<i+3;k++){const x=p.getX(k),y=p.getY(k),z=p.getZ(k),lump=sin(x*3.9+y*3.3+.4)*cos(z*3.6-y*2.1),fine=sin(x*10.3+z*8.1+y*9.7)*cos(z*9.4+x*3.1),r=1+.2*lump+.1*fine;list.push(x*r,y*r*(y<0?.7:1),z*r);const s=min(1.15,max(.34,.64+.42*y+.2*fine));tint.push(s,s,s*.96)}}
  g.dispose();const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(list,3));out.setAttribute('normal',new T.Float32BufferAttribute(list.map((v,i)=>{const k=floor(i/3)*3;return v/(hypot(list[k],list[k+1],list[k+2])||1)}),3));out.setAttribute('color',new T.Float32BufferAttribute(tint,3));return out
 })()
 const wood=new T.CylinderGeometry(.16,.3,1,5,1,true).translate(0,.5,0)
 // Trees stand where the 2022 photo shows bush. On lost land they are a sketch. A
 // tree stands on each house lot until the first photo that shows the house.
 const plants=[]
 trees.forEach(([x,z],i)=>{if(phone&&i%2||onTrack(x,z)<1.35)return;plants.push({x,z,wide:4.6+3.4*vary(i,4),tall:7.4+4.8*vary(i,7)-(i>=trees.length-sketched?2.5:0),until:i<trees.length-sketched?99:4.1,i})})
 roofs.forEach(([when,,ring],i)=>{let x=0,z=0;for(let k=0;k<ring.length;k+=2){x+=ring[k];z+=ring[k+1]}x/=ring.length;z/=ring.length;plants.push({x,z,wide:4.8+2.8*vary(i,3),tall:8+4*vary(i,5),until:born(when),i:i+9000})})
 const leaf=new T.MeshStandardMaterial({color:0xffffff,roughness:1,vertexColors:true}),bark=new T.MeshStandardMaterial({color:0x8d8272,roughness:1})
 leaf.onBeforeCompile=s=>{Object.assign(s.uniforms,u)
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vAt;').replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 spot=instanceMatrix*vec4(0.,0.,0.,1.);vAt=vec2((spot.x-('+frame.west.toFixed(1)+'))/'+frame.size.toFixed(1)+',1.-(spot.z-('+frame.north.toFixed(1)+'))/'+frame.size.toFixed(1)+');')
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vAt;\n'+shots).replace('#include <color_fragment>','#include <color_fragment>\nvec4 seen=shot(vAt);float pale=dot(seen.rgb,vec3(.33));diffuseColor.rgb=mix(diffuseColor.rgb,(seen.rgb*1.9+.012)*(.55+dot(vColor,vec3(1.1))),seen.a*.72*smoothstep(.2,.1,pale));')}
 leaf.customProgramCacheKey=()=>'history-leaf'
 const tops=new T.InstancedMesh(crown,leaf,plants.length),posts=new T.InstancedMesh(wood,bark,plants.length),pose=new T.Object3D(),shade=new T.Color()
 tops.name='Bush';posts.name='Trunks';tops.castShadow=true;tops.receiveShadow=posts.receiveShadow=true
 for(const m of [tops,posts]){m.frustumCulled=false;land.add(m)}
 const greens=[0x5f7142,0x6d7b4b,0x55683f,0x7a7d53,0x827a5c],shifting=[],mover=new Uint8Array(count);for(const k of moving)mover[k]=1
 plants.forEach((p,i)=>{p.k=cellOf(p.x,p.z);p.turn=vary(p.i,2)*6.28;p.squash=.86+.24*vary(p.i,9);if(mover[p.k]||p.until<99)shifting.push(i);tops.setColorAt(i,shade.set(greens[floor(vary(p.i,6)*5)]).multiplyScalar(.86+.3*vary(p.i,8)))})
 function plant(i,now){
  const p=plants[i],grown=smooth(4,15,shore[p.k])*(p.until<99?1-smooth(p.until-.75,p.until-.3,now):1),y=ground[p.k],h=min(p.tall*.42,p.wide*.9)*grown
  pose.rotation.set(0,p.turn,0)
  if(grown<.02){pose.scale.setScalar(1e-4);pose.position.set(p.x,-20,p.z);pose.updateMatrix();tops.setMatrixAt(i,pose.matrix);posts.setMatrixAt(i,pose.matrix);return}
  pose.position.set(p.x,y+p.tall*grown-h,p.z);pose.scale.set(p.wide*grown,h,p.wide*p.squash*grown);pose.updateMatrix();tops.setMatrixAt(i,pose.matrix)
  pose.position.set(p.x,y-.4,p.z);pose.scale.set(1,p.tall*grown-h*.8,1);pose.updateMatrix();posts.setMatrixAt(i,pose.matrix)
 }
 // --- Houses ---------------------------------------------------------------------------------------------
 const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.82,side:T.DoubleSide}),towns=[]
 {
  const groups=new Map(),tone=new T.Color(),side=new T.Color(0xded9cb)
  for(const [when,colour,flat] of roofs){
   const b=born(when);if(!groups.has(b))groups.set(b,{p:[],c:[]})
   const {p,c}=groups.get(b),ring=[];for(let i=0;i<flat.length;i+=2)ring.push([flat[i]/2,flat[i+1]/2])
   let a=0,cx=0,cz=0;ring.forEach(([x,z],i)=>{const [u,v]=ring[(i+1)%ring.length];a+=x*v-u*z;cx+=x/ring.length;cz+=z/ring.length});if(a<0)ring.reverse();a=abs(a)/2
   const y=min(...ring.map(q=>survey(...q)))-.3,h=y+(a<45?2.9:a<140?3.7:4.4),peak=h+min(1.7,sqrt(a)*.12)
   tone.setRGB((colour>>8)/15,(colour>>4&15)/15,(colour&15)/15,T.SRGBColorSpace);tone.multiplyScalar(.94)
   const add=(q,k)=>{p.push(...q);c.push(k.r,k.g,k.b)},hub=ring.every(([x,z],i)=>{const [u,v]=ring[(i+1)%ring.length];return (x-cx)*(v-cz)-(u-cx)*(z-cz)>.4})
   ring.forEach(([x,z],i)=>{const [u,v]=ring[(i+1)%ring.length];for(const q of [[x,y,z],[x,h,z],[u,y,v],[u,y,v],[x,h,z],[u,h,v]])add(q,side);if(hub)for(const q of [[cx,peak,cz],[u,h,v],[x,h,z]])add(q,tone)})
   if(!hub)for(const [i,j,k] of T.ShapeUtils.triangulateShape(ring.map(q=>new T.Vector2(...q)),[]))for(const e of [i,k,j])add([ring[e][0],h,ring[e][1]],tone)
  }
  for(const [b,{p,c}] of groups){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.computeVertexNormals();const m=new T.Mesh(g,paint);m.name='Houses from '+years[b];m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.userData.born=b;land.add(m);towns.push(m)}
 }
 // --- Jetties, the boat ramp and the race track ------------------------------------------------------------
 const timber=new T.MeshStandardMaterial({color:0x9a8264,roughness:.9}),pale=new T.MeshStandardMaterial({color:0xc9c3b4,roughness:.9}),works=[]
 for(const j of jetties){
  const g=new T.Group(),[ax,az]=j.from,[bx,bz]=j.to,l=hypot(bx-ax,bz-az)+14,a=atan2(bz-az,bx-ax),deck=new T.Mesh(new T.BoxGeometry(l,.35,3.4),timber),m=ceil(l/7)
  deck.position.set(l/2-14,2.1,0);deck.castShadow=true;g.add(deck);const pile=new T.InstancedMesh(new T.CylinderGeometry(.24,.24,16,6),timber,(m+1)*2)
  for(let i=0;i<=m;i++)for(const s of [0,1]){pose.position.set(-14+l*i/m,-5.9,s?1.5:-1.5);pose.rotation.set(0,0,0);pose.scale.set(1,1,1);pose.updateMatrix();pile.setMatrixAt(i*2+s,pose.matrix)}
  pile.castShadow=true;g.add(pile)
  const head=new T.Mesh(new T.BoxGeometry(6,.35,11),timber);head.position.set(l-14,2.12,0);head.castShadow=true;g.add(head)
  g.position.set(ax,0,az);g.rotation.y=-a;g.name=j.name;g.userData.show=j.show;land.add(g);works.push(g)
 }
 {const [ax,az]=ramp.from,[bx,bz]=ramp.to,l=hypot(bx-ax,bz-az),g=new T.Mesh(new T.BoxGeometry(l+10,.5,6),pale);g.position.set((ax+bx)/2,.55,(az+bz)/2);g.rotation.set(0,-atan2(bz-az,bx-ax),.07,'YXZ');g.receiveShadow=true;g.name='Boat ramp';g.userData.show=ramp.show;land.add(g);works.push(g)}
 // Flat strips laid on whatever is there now: ground, or the top of the water.
 const strips=[]
 function strip(runs,width,colour,{dash=()=>false,parent=scene,gap=14,close=false}={}){
  const mid=[],ix=[];let odd=0
  for(const run of runs){
   const line=[];for(let i=1;i<run.length;i++){const [a,b]=[run[i-1],run[i]],m=max(1,round(hypot(b[0]-a[0],b[1]-a[1])/gap));for(let k=i>1?1:0;k<=m;k++)line.push([mix(a[0],b[0],k/m),mix(a[1],b[1],k/m)])}
   line.forEach((q,i)=>{const a=line[max(0,i-1)],b=line[min(line.length-1,i+1)],l=hypot(b[0]-a[0],b[1]-a[1])||1,s=mid.length;mid.push([q[0],q[1],-(b[1]-a[1])/l*width/2,(b[0]-a[0])/l*width/2]);if(!i)return;odd++;if(dash(...q)&&odd%3===0)return;const e=s*2;ix.push(e-2,e-1,e,e,e-1,e+1)})
  }
  const p=new Float32Array(mid.length*6),g=new T.BufferGeometry();mid.forEach(([x,z,u,v],i)=>p.set([x+u,0,z+v,x-u,0,z-v],i*6));g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex(ix)
  const m=new T.Mesh(g,new T.MeshBasicMaterial({color:colour,side:T.DoubleSide,transparent:true,opacity:.95}));m.frustumCulled=false;m.renderOrder=6;parent.add(m);const s={mesh:m,p,mid};strips.push(s);return s
 }
 const inFrame=([x,z])=>x>frame.west+2&&x<east-2&&z>frame.north+2&&z<south-2
 // The 1936 and 1979 surveys only covered part of the shore, so only that part shows.
 const parts=s=>{const runs=[];for(const r of shoreOf(s.year)){let run=[];for(const q of r){if(inFrame(q)&&(s.year===1886||s.known(...q)))run.push(q);else{if(run.length>1)runs.push(run);run=[]}}if(run.length>1)runs.push(run)}return runs}
 const old=stops.map(s=>{const o=strip(parts(s),phone?6:4.2,lineColours[s.year],{dash:(x,z)=>!s.known(x,z)});o.mesh.name='Shore '+s.year;return o})
 const oval=strip([Array.from({length:73},(_,i)=>{const a=i/72*2*PI,x=cos(a)*track.long,z=sin(a)*track.wide;return [track.x+x*cos(track.turn)-z*sin(track.turn),track.z+x*sin(track.turn)+z*cos(track.turn)]})],8,0xf6e3ae,{dash:()=>true,gap:9});oval.mesh.name='Race track'
 // --- The originals -------------------------------------------------------------------------------------------
 const papers=new Map(),loaded=new Map(),want=new Set()
 let show=mode==='map'?1:0,now=-1,state=historyPose(0),current=mode,drawn=''
 function fetchArt(key){
  if(!online||!page||loaded.has(key))return
  loaded.set(key,null);const image=new Image();image.decoding='async'
  image.onload=()=>{
   if(gone)return
   const {width:w,height:h}=image,k=min(1,limit/max(w,h));let from=image
   if(k<1){from=canvas(round(w*k),round(h*k));from.getContext('2d').drawImage(image,0,0,from.width,from.height)}
   const t=new T.Texture(from);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.needsUpdate=true;loaded.set(key,t);trash.push(t);drawn='';place();redraw()
  }
  image.onerror=()=>loaded.delete(key);image.src=originals[key].file
 }
 let gone=false
 function paper(key){
  if(papers.has(key))return papers.get(key)
  const {corners,photo}=originals[key],[a,b,c,d]=corners,g=new T.BufferGeometry()
  // Eight by eight, so a skewed sheet keeps its picture straight.
  const m=8,p=[],uv=[],ix=[];for(let j=0;j<=m;j++)for(let i=0;i<=m;i++){const s=i/m,t=j/m,x=mix(mix(a[0],b[0],s),mix(d[0],c[0],s),t),z=mix(mix(a[1],b[1],s),mix(d[1],c[1],s),t);p.push(x,0,z);uv.push(s,1-t);if(i&&j){const e=j*(m+1)+i;ix.push(e-m-2,e-1,e-m-1,e-m-1,e-1,e)}}
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix)
  const skin=new T.MeshBasicMaterial({color:0xf3ead6,transparent:true,toneMapped:false,depthWrite:false});if(!photo)skin.color.set(0xefe2c4)
  // On a photo, the first lots can lie over the top.
  if(photo){skin.onBeforeCompile=s=>{s.uniforms.marks=u.marks;s.uniforms.ghosts=u.ghosts
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vAt;').replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=uv;')
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vAt;uniform sampler2D marks;uniform float ghosts;').replace('#include <map_fragment>','#include <map_fragment>\nvec4 mark=texture2D(marks,vAt);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.33,.27),mark.g*.17*ghosts);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.74,.66),mark.r*.62*ghosts);')};skin.customProgramCacheKey=()=>'history-photo'}
  const o=new T.Mesh(g,skin);o.name=originals[key].name;o.frustumCulled=false;o.visible=false;table.add(o);papers.set(key,o);return o
 }
 function place(){
  const {a,b,f}=state,one=stops[a].sheet,two=stops[b].sheet,under=stops[a].ground||one,over=stops[b].ground||two
  for(const key of show>0?[one,two]:[])fetchArt(key)
  for(const key of show<1?[under,over]:[])if(originals[key].photo)fetchArt(key)
  // Drop pictures that are far from this year, so a phone does not fill up.
  for(const [key,t] of loaded)if(t&&!stops.some((s,i)=>(s.sheet===key||s.ground===key)&&abs(i-state.now)<(phone?1.6:3.4))){t.dispose();trash.splice(trash.indexOf(t),1);loaded.delete(key);const o=papers.get(key);if(o){o.material.map=null;o.material.needsUpdate=true}}
  const shot=(key,s,h)=>{const t=originals[key].photo&&loaded.get(key);u[s].value=t||blank;u[h].value=t?1:0};shot(under,'shotA','hasA');shot(over,'shotB','hasB');u.blend.value=f;u.fresh.value=(stops[a].ground?1-f:0)+(stops[b].ground?f:0);u.ghosts.value=lines||show<.5?1:0;u.since.value.set(smooth(1.3,1.9,state.now),smooth(2.3,2.9,state.now))
  for(const o of papers.values())o.visible=false
  if(show>0){
   const lay=(key,opacity,rise)=>{if(opacity<=.004)return;const o=paper(key),t=loaded.get(key)||null;if(o.material.map!==t){o.material.map=t;o.material.color.set(t?key==='map'?0xf5f2e9:0xffffff:0xe6dcc6);o.material.needsUpdate=true}o.position.y=desk+rise;o.renderOrder=20+rise;o.material.opacity=opacity;o.visible=true}
   lay(one,show,0);if(two!==one)lay(two,show*f,.6)
  }
  land.visible=show<.999
  const paperOnly=show>.5,here=stops[state.step],flat=paperOnly&&!originals[here.sheet].photo
  for(const [i,s] of old.entries()){const past=smooth(i+.3,i+.7,state.now),kept=lines||stops[i].year===1886&&!paperOnly;s.mesh.visible=kept&&stops[i].mark&&past>0&&!(flat&&show>=.999);s.mesh.material.opacity=.95*past;s.mesh.renderOrder=paperOnly?30:6}
  oval.mesh.visible=(lines||!paperOnly)&&state.now>.3&&!(flat&&show>=.999);oval.mesh.material.opacity=.9*smooth(.3,.6,state.now);oval.mesh.renderOrder=paperOnly?30:6
 }
 function lay(){
  const lift=show>.5?desk+1.4:0
  for(const s of strips){if(!s.mesh.visible&&s.done===lift+':'+now)continue
   s.mid.forEach(([x,z],i)=>{const y=lift||surfaceAt(x,z)+.55;s.p[i*6+1]=s.p[i*6+4]=y});s.mesh.geometry.attributes.position.needsUpdate=true}
 }
 // --- One moment in time ------------------------------------------------------------------------------------------
 function move(){
  const {a,b,f}=state,A=fields[a],B=fields[b]
  for(const k of moving){const d=A[k]+(B[k]-A[k])*f;shore[k]=d;P[k*3+1]=ground[k]=level(d,high[k],deep[k%n])}
  for(const k of moving)slope(k)
  sheet.attributes.position.needsUpdate=sheet.attributes.normal.needsUpdate=shoreline.needsUpdate=true;sides()
  for(const i of shifting)plant(i,state.now);tops.instanceMatrix.needsUpdate=posts.instanceMatrix.needsUpdate=true
  for(const m of towns){const g=smooth(m.userData.born-.6,m.userData.born-.1,state.now);m.visible=g>0;m.scale.y=max(.01,g);m.position.y=3*(1-g)}
  for(const g of works){const [from,to]=g.userData.show;g.visible=state.now>=from&&state.now<=to}
 }
 plants.forEach((_,i)=>plant(i,0));tops.computeBoundingSphere?.();move();sides()
 function set({t,clock=0}){
  const next=historyPose(t);if(ripples)ripples.offset.set(clock*.012%1,clock*.007%1)
  if(next.now!==now){state=next;now=next.now;move();place();lay()}
 }
 return {scene,set,near:40,far:9000,reach:6400,heightAt,surfaceAt,fields,plants,towns,works,
  get state(){return state},get mode(){return current},get flat(){return current==='map'},get lift(){return show>.5?desk:0},
  // Fades between the sheet and the land. Returns true while it is still moving.
  tick(dt){const goal=current==='map'?1:0;if(show===goal)return false;const was=show>.5;show=goal>show?min(goal,show+dt/.8):max(goal,show-dt/.8);place();if(was!==show>.5||show===goal)lay();return true},
  setMode(next,now=false){current=next;if(now){show=next==='map'?1:0}place();lay()},setLines(on){lines=on;place();lay()},
  dispose(){gone=true;for(const t of trash)t.dispose()}}
}
