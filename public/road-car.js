// Four-seat concept, metres. The nose points towards +X. The road and
// contact shadows stay with the vehicle when the comparison view changes.
export function roadCar(T){
 const car=new T.Group()
 car.name='Four-seat autonomous electric car'
 const finish=(color,metalness=.1,roughness=.45)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide})
 const pearl=finish(0xe6f0ec,.28,.25),aqua=finish(0x0d8887,.34,.25),dark=finish(0x12222c)
 const rubber=finish(0x15181d,0,.87),nickel=finish(0xd6e1e8,.55,.22),leather=finish(0xe0b57c,0,.69)
 const glass=finish(0x4f95ae,.25,.14)
 Object.assign(glass,{transparent:true,opacity:.28,depthWrite:false})
 const lamp=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide})
 const ice=lamp(0xdbffff),red=lamp(0xff533c),amber=lamp(0xffb538)
 const sphere=new T.SphereGeometry(1,24,14)
 function mesh(geo,mat,x=0,y=0,z=0){
  const part=new T.Mesh(geo,mat)
  part.position.set(x,y,z)
  car.add(part)
  return part
 }
 function oval(x,y,z,w,h,d,mat){
  const p=mesh(sphere,mat,x,y,z)
  p.scale.set(w/2,h/2,d/2)
  return p
 }
 function box(x,y,z,w,h,d,mat){
  return mesh(new T.BoxGeometry(w,h,d),mat,x,y,z)
 }
 // Sweep painted surfaces and glazing over successive body cross sections.
 function panel(rows,mat){
  const g=new T.BufferGeometry(),v=[],faces=[],cols=rows[0].length
  for(const [i,row] of rows.entries())for(const [j,p] of row.entries()){
   const k=i*cols+j
   v.push(...p)
   if(i&&j)faces.push(k-cols-1,k-1,k,k-cols-1,k,k-cols)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(v,3))
  g.setIndex(faces)
  g.computeVertexNormals()
  return mesh(g,mat)
 }
 function trim(points,r,mat){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  return mesh(new T.TubeGeometry(curve,Math.max(5,points.length*3),r,8),mat)
 }
 const axles=[-1.43,1.43],sides=[-1,1]
 const width=x=>.925-.29*Math.max(0,(Math.abs(x)-1.89)/.36)**2.6
 const deck=x=>.916-.085*Math.max(0,(x-1.3)/.95)**1.6
 const slices=Array.from({length:91},(_,i)=>-2.25+i*.05)
 for(const x of axles)for(let i=0;i<=24;i++)slices.push(x+.39*Math.cos(Math.PI*i/24))
 slices.sort((a,b)=>a-b)
 const arch=x=>{
  const d=Math.abs(Math.abs(x)-1.43)
  return d<=.390001 ? .34+Math.sqrt(Math.max(0,.39**2-d*d)) : .17
 }
 box(0,.435,0,4.16,.52,1.3,dark)
 for(const s of sides){
  const shell=slices.map(x=>{
   const w=width(x),y=arch(x),h=deck(x)
   return [[x,y,s*(w-.08)],[x,y+.055,s*(w-.03)],[x,y+.083,s*(w-.018)],
    [x,(y+h)/2,s*(w-.01)],[x,h-.104,s*w],[x,h-.047,s*(w-.016)],[x,h,s*(w-.086)],[x,h+.02,0]]
  })
  panel(shell.map(r=>r.slice(0,2)),dark)
  panel(shell.map(r=>r.slice(1,3)),aqua)
  panel(shell.map(r=>r.slice(2)),pearl)
  for(const x of [-1.02,-.04,1.02]){
   trim([[x,.265,s*.91],[x,.545,s*.916],[x,.763,s*.926],[x,.892,s*.891]],.005,dark)
  }
  for(const x of [-.79,.165])oval(x,.789,s*.925,.176,.035,.023,dark)
  box(0,.31,s*.913,1.87,.018,.008,aqua)
  trim([[-1.88,.235,s*.896],[-2.06,.23,s*.847],[-2.25,.23,s*.582]],.021,aqua)
  trim([[1.88,.235,s*.896],[2.06,.23,s*.847],[2.25,.23,s*.582]],.021,aqua)
  for(const x of axles){
   const z=.785*s,y=.34
   function disc(r,depth,side,mat){
    const p=mesh(new T.CylinderGeometry(r,r,depth,48),mat,x,y,z+side*s)
    p.rotation.x=Math.PI/2
   }
   function ring(r,t,side,mat){mesh(new T.TorusGeometry(r,t,10,52),mat,x,y,z+side*s)}
   disc(.34,.158,0,rubber)
   ring(.297,.043,.079,rubber)
   disc(.258,.022,.098,dark)
   ring(.23,.012,.109,nickel)
   disc(.178,.008,.111,finish(0x49545b,.5))
   for(let i=0;i<7;i++){
    const a=i*2*Math.PI/7
    const p=oval(x+.133*Math.cos(a),y+.133*Math.sin(a),z+.122*s,.211,.046,.021,nickel)
    p.rotation.z=a+.19
   }
   disc(.071,.023,.125,dark)
   disc(.038,.025,.13,aqua)
   const lip=Array.from({length:25},(_,i)=>[x+.39*Math.cos(i*Math.PI/24),y+.39*Math.sin(i*Math.PI/24),s*.884])
   trim(lip,.018,dark)
  }
 }
 for(const s of sides){
  const x=2.25*s,h=deck(x)
  panel([[.17,.555],[.226,.605],[h-.105,.635],[h-.047,.619],[h,.549],[h+.02,0]].map(([y,w])=>[[x,y,-w],[x,y,w]]),pearl)
  oval(x,.36,0,.042,.16,1.12,dark)
  trim([[x,.228,-.59],[x*1.008,.21,0],[x,.228,.59]],.027,aqua)
  trim([[x,.179,-.545],[x*1.008,.16,0],[x,.179,.545]],.029,dark)
  for(const y of [.334,.368,.402])box(x*1.01,y,0,.009,.011,.869,finish(0x3d5258))
  oval(x,.51,0,.033,.069,.069,aqua)
  const band=[-1,1].map(t=>[2.08*s,h-.125,.868*t])
  band.splice(1,0,[2.25*s,h-.123,-.64],[2.262*s,h-.11,0],[2.25*s,h-.123,.64])
  trim(band,.052,dark)
  trim(band.map(([x,y,z])=>[x+.047*s,y+.007,z]),.018,s>0?ice:red)
  for(const t of sides)oval(2.08*s,h-.119,.859*t,.15,.028,.044,s>0?amber:red)
 }

 // Panoramic canopy, front and rear windscreens, pillar seals and sensor bar.
 const roof=[[-1.8,.934,.834],[-1.68,1.18,.807],[-1.51,1.41,.777],[-1.31,1.54,.744],
  [-1.1,1.584,.73],[-.64,1.61,.727],[-.035,1.615,.73],[.41,1.59,.739],
  [.685,1.53,.753],[.92,1.385,.777],[1.21,1.15,.806],[1.54,.934,.833]]
 const crown=roof.map(([x,y,w])=>[[x,y,-w],[x,y+.04,-w*.77],[x,y+.058,0],[x,y+.04,w*.77],[x,y,w]])
 panel(crown.slice(0,4),glass)
 panel(crown.slice(3,9),pearl)
 panel(crown.slice(8),glass)
 for(const s of sides){
  const side=roof.map(([x,y,w])=>[[x,.904,s*.868],[x,y,s*w]])
  panel(side,glass)
  trim(side.map(r=>r[1]),.035,dark)
  trim(side.map(r=>[r[1][0],r[1][1]+.018,r[1][2]+.013*s]),.025,pearl)
  trim(side.map(r=>r[0]),.026,dark)
  trim(side[6],.032,dark)
  trim([[1.34,.935,.858*s],[1.16,1.04,.895*s]],.031,dark)
  oval(1.15,1.053,.91*s,.166,.081,.117,dark)
  oval(1.104,1.05,.957*s,.055,.036,.023,ice)
 }
 for(const i of [0,3,8,roof.length-1])trim(crown[i],.023,dark)
 panel([[-1.79,.934],[-1.71,.958],[1.43,.958],[1.54,.93]].map(([x,y])=>[[x,y,-.845],[x,y,.845]]),dark)
 oval(-.18,.956,0,1.53,.11,.25,dark)
 oval(.425,1.652,0,.26,.087,.81,dark)
 oval(.516,1.66,0,.093,.044,.69,aqua)
 for(const z of [-.34,0,.34])oval(.519,1.656,z,.066,.062,.084,dark)
 for(const x of [-.855,.315])for(const z of [-.408,.408]){
  oval(x,1.095,z,.236,.599,.504,dark).rotation.z=.16
  oval(x+.03,1.107,z,.228,.56,.491,leather).rotation.z=.16
  oval(x-.046,1.401,z,.194,.199,.342,leather)
  oval(x+.183,.981,z+Math.sign(z)*.255,.399,.083,.086,dark)
  box(x-.039,1.326,z,.09,.102,.157,dark)
 }
 oval(1.27,.927,0,.55,.13,1.56,dark)
 box(1.061,1.022,0,.033,.18,.375,dark).rotation.z=-.25

 // A sealed lane, broken edge paint and soft tyre contact shadows.
 const grain=new Uint8Array(256*256*4)
 let seed=91
 for(let i=0;i<grain.length;i+=4){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  const v=7+(seed>>>28)
  grain.set([v,v+3,v+6,255],i)
 }
 const asphalt=new T.DataTexture(grain,256,256)
 asphalt.wrapS=asphalt.wrapT=T.RepeatWrapping
 asphalt.repeat.set(6,1)
 asphalt.needsUpdate=true
 const road=mesh(new T.PlaneGeometry(24,4),new T.MeshBasicMaterial({map:asphalt}))
 road.rotation.x=-Math.PI/2
 const chalk=lamp(0xc5d2d0)
 for(let x=-9;x<=9;x+=3)box(x,.003,-1.52,1.52,.005,.078,chalk)
 const shadow=new T.ShaderMaterial({
  vertexShader:'varying vec2 v; void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v; void main(){vec2 p=v*v; gl_FragColor=vec4(.01,.03,.05,.89*(1.-smoothstep(.07,1.,dot(p,p))));}',
  transparent:true,depthWrite:false
 })
 function patch(x,z,w,d){mesh(new T.PlaneGeometry(w,d),shadow,x,.007,z).rotation.x=-Math.PI/2}
 patch(0,0,5.4,2.54)
 for(const x of axles)for(const s of sides)patch(x,s*.805,.8,.57)
 return car
}
