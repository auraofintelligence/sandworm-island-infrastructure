const {test}=require('node:test')
const assert=require('node:assert/strict')
const {junctionFrame}=require('../public/brisbane-junction.js')
const routes=['diverge','merge','through']
const pathY=x=>{
  const t=Math.max(0,Math.min(1,(x-252)/288))
  return 134-90*t*t*(3-2*t)
}

test('Every switch movement has a clear chamber and both routes are locked before entry',()=>{
  for(const route of routes){
    let previous=junctionFrame(route,0),inside=0
    for(let t=1;t<=1000;t++){
      const row=junctionFrame(route,t/1000)
      assert.ok(row.setting>=0&&row.setting<=1)
      if(row.setting!==previous.setting){
        assert.ok(!row.occupied&&!previous.occupied)
        assert.deepEqual(row.active,previous.active)
      }
      if(row.occupied){
        inside++
        assert.equal(row.locked,true)
        assert.equal(row.setting,route==='through'?0:1)
      }
      if(row.active.x!==previous.active.x)assert.ok(previous.locked||row.locked)
      if(row.step===4)assert.ok(!row.locked&&!row.occupied)
      previous=row
    }
    assert.ok(inside>0)
    assert.equal(previous.step,4)
  }
})

test('Active contact follows the chosen path in either direction while the other approach holds',()=>{
  for(const route of routes){
    const reverse=route==='merge'
    assert.equal(junctionFrame(route,0).active.x,reverse?720:80)
    assert.equal(junctionFrame(route,1).active.x,reverse?80:720)
    for(let t=0;t<=1000;t++){
      const row=junctionFrame(route,t/1000)
      const {active,opposite,waiting}=row
      assert.equal(active.reverse,reverse)
      assert.equal(opposite.reverse,!reverse)
      const y=route==='through'?134:pathY(active.x)
      assert.ok(Math.abs(y-active.y)<1e-9)
      const slope=(pathY(active.x+.001)-pathY(active.x-.001))/.002
      assert.ok(Math.abs(Math.tan(active.angle*Math.PI/180)-(route==='through'?0:slope))<.00001)
      if(reverse){
        assert.equal(waiting.x,720)
        assert.equal(waiting.y,134)
        assert.ok(waiting.x-36>655)
      }else assert.equal(waiting,null)
    }
  }
})

test('The drawn body envelopes remain apart, including the held pod and opposite lane',()=>{
  // Diagram units only. This checks the SVG symbols, not full-size clearance.
  for(const route of routes)for(let t=0;t<=1000;t++){
    const {active,opposite,waiting}=junctionFrame(route,t/1000)
    const a=active.angle*Math.PI/180
    for(const u of [-36,36])for(const v of [7,35]){
      const x=active.x+u*Math.cos(a)-v*Math.sin(a)
      const y=active.y+v*Math.cos(a)+u*Math.sin(a)
      assert.ok(x>14&&x<785)
      assert.ok(y<opposite.y-35)
      if(waiting)assert.ok(x<waiting.x-36||y<waiting.y)
    }
  }
  for(const t of [NaN,Infinity,-.1,1.1])assert.throws(()=>junctionFrame('merge',t),RangeError)
  assert.throws(()=>junctionFrame('cross',0),RangeError)
})
