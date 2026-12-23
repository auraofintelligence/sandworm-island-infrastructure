const test=require('node:test')
const assert=require('node:assert/strict')
const T=require('../public/three.min.js')
const {reefCast,makeCast,drawCastSymbol,attachCast}=require('../public/reef-cast.js')
const {createCampus}=require('../public/mallon-campus.js')
const {deckOffset}=require('../public/mallon-hardstand.js')
const {origin}=require('../public/mallon-layout.js')
const {gumpiLoop}=require('../public/straddie-start.js')
const {local}=require('../public/tunnel-plan.js')

test('Studio cast matches the two rings and six inclined ribs on a Mallon casting rack',()=>{
 const stop=gumpiLoop().points.find(p=>p.name.startsWith('Mallon'))
 const [x,z]=local([stop.lon,stop.lat]).map((u,i)=>u-origin[i])
 const campus=createCampus(T,new T.Group(),x,z,6)
 const zone=campus.zones.find(p=>p.id==='reef'),k=zone.width/39
 const block=makeCast(T)
 block.updateMatrixWorld()
 const bounds=new T.Box3().setFromObject(block)
 assert.equal(block.children.length,8)
 assert.ok(Math.abs(bounds.max.x-bounds.min.x-3.7228)<1e-6)
 assert.ok(Math.abs(reefCast.diameter-3.7228)<1e-6)
 const position=new T.Matrix4().makeScale(k,k,k).setPosition(zone.x-12.7*k,deckOffset,zone.z-9.3*k)
 const actual=new T.Matrix4()
 for(const piece of block.children){
  const expected=position.clone().multiply(piece.matrix)
  const batch=campus.root.children.find(o=>o.isInstancedMesh&&o.geometry.type===piece.geometry.type)
  assert.deepEqual(batch.geometry.parameters,piece.geometry.parameters)
  let match=false
  for(let i=0;i<batch.count;i++){
   batch.getMatrixAt(i,actual)
   if(Math.abs(expected.elements[13]-actual.elements[13])>.001)continue
   if(actual.elements.every((v,j)=>Math.abs(v-expected.elements[j])<.0001)){match=true;break}
  }
  assert.ok(match,piece.geometry.type+' on first rack')
 }
})

test('Amity plan symbols draw the two scaled ring outlines and all six ribs',()=>{
 const arcs=[],lines=[]
 const ctx={save(){},restore(){},translate(){},beginPath(){},stroke(){},moveTo(){},
  arc(x,y,r){arcs.push([r,this.lineWidth])},lineTo(x,y){lines.push([x,y])}}
 drawCastSymbol(ctx,0,0)
 assert.deepEqual(arcs,reefCast.rings.map(([,r])=>[r,2*r*reefCast.tube]))
 assert.deepEqual(lines,reefCast.ribs.map(([,b])=>[b[0],b[2]]))
})

test('Cast viewer draws only on demand and supports rotation when WebGL is unavailable',()=>{
 let show,frame,allocations=0
 global.window={devicePixelRatio:1}
 global.document={hidden:false,addEventListener(){},removeEventListener(){},
  createElement(){allocations++;return {getContext(){return null}}}}
 global.requestAnimationFrame=fn=>{frame=fn;return 1}
 global.cancelAnimationFrame=()=>{}
 global.ResizeObserver=class{observe(){} disconnect(){}}
 global.IntersectionObserver=class{constructor(fn){show=fn} observe(){} disconnect(){}}
 const points=[]
 const ctx={clearRect(){points.length=0},save(){},restore(){},setTransform(){},beginPath(){},
  stroke(){},moveTo(){},lineTo(x,y){points.push([x,y])}}
 const events={},canvas={style:{},setAttribute(){},focus(){},addEventListener(t,f){(events[t]??=[]).push(f)},hasAttribute(){return true},getContext(){return ctx},clientWidth:320,clientHeight:210}
 const detach=attachCast(canvas,T)
 const draw=()=>{const render=frame;frame=null;render();assert.equal(frame,null);return points.slice()}
 assert.equal(allocations,0)
 show([{isIntersecting:true}])
 const before=draw()
 assert.equal(allocations,1)
 assert.ok(before.length>0)
 const press=key=>events.keydown.forEach(f=>f({key,preventDefault(){}}))
 press('ArrowRight')
 assert.notDeepEqual(draw(),before)
 show([{isIntersecting:false}])
 press('ArrowUp')
 assert.equal(frame,null)
 detach()
})
