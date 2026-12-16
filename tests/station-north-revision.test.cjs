const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {northStation,northGround,northLink,northGuide,landing,passageWidth}=require('../public/station-north.js');
const {mallonRoute}=require('../public/mallon-route.js');
const {mallonAxis}=require('../public/station-axis.js');
const {profile}=require('../public/station-profile.js');
const {gumpiLoop}=require('../public/straddie-start.js');

const close=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b);
const revision=mallonRoute(T,gumpiLoop(),'shared-north');
const station=northStation(T,revision);
const rear=profile.trackZ-profile.spacing-profile.platformWidth/2;
test('North revision uses the shared loop bearing with the same platform, cuts and cameras',()=>{
  const axis=mallonAxis(T,revision),rail=new T.Group();
  close(station.bearing,38.264,.001);
  close(station.yaw,axis.yaw);
  close(northStation(T).bearing,21.669,.001);
  station.place(rail);
  const tunnels=new T.Plane(new T.Vector3(-1,0,0),21.32).applyMatrix4(rail.matrix);
  const boarding=new T.Plane(new T.Vector3(0,0,-1),30.5).applyMatrix4(rail.matrix);
  for(const [angle,x,z] of [[Math.PI/2,20,profile.trackZ-profile.spacing/2],[-1.56,8,22.92],[.035,0,26]]){
    const [a,,east,,south]=station.camera([angle,.009,x,-12.64,z,8.9]);
    const world=rail.localToWorld(new T.Vector3(x,-12.64,z));
    close(east,world.x);close(south,world.z);close(a,angle+axis.yaw);
    close(tunnels.distanceToPoint(world),21.32-x);
    close(boarding.distanceToPoint(world),30.5-z);
  }
  const [sx,sz]=station.point(-45),[ex,ez]=station.point(45);
  close(Math.atan2(ex-sx,sz-ez)*180/Math.PI,axis.bearing);
});

test('Plan labels point along the revised running bore in opposite directions',()=>{
  const labels=[],saved=global.document;
  global.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(s){labels.push(s)}})})};
  try{
    const overlay=northGuide(T,station);
    assert.deepEqual(labels,['Yuli-Moopi  38.3°','QUAMPI  218.3°']);
    for(const strip of overlay.children.slice(0,2)){
      for(const end of [-45,45]){
        const world=strip.localToWorld(new T.Vector3(end,0,0));
        const [x,z]=station.point(end);
        close(world.x,x);close(world.z,z);
      }
    }
  }finally{
    if(saved===undefined)delete global.document;else global.document=saved;
  }
});

for(const choice of ['shared-north','north','both','original']){
  test('North '+choice+' keeps the lift clear and the passage open to both edges of the platform',()=>{
    const model=northStation(T,mallonRoute(T,gumpiLoop(),choice));
    const ground=new T.Group(),link=new T.Group(),rail=new T.Group();
    model.place(rail);
    northGround(T,ground,new T.MeshBasicMaterial({side:T.DoubleSide}),68.66,-97.2,model);
    northLink(T,link,model);
    ground.updateMatrixWorld();link.updateMatrixWorld();
    for(const [x,z] of model.cavity)assert.ok(Math.abs(x)<68.66&&z<32&&z> -97.2);
    const ray=([x,z])=>new T.Raycaster(new T.Vector3(x,0,z),new T.Vector3(0,-1,0));
    // Four corners around the fixed shaft and lift waiting area.
    for(const x of [1.3,5.3])for(const z of [15.3,21]){
      const p=rail.worldToLocal(new T.Vector3(x,0,z));
      assert.ok(p.z<profile.trackZ-profile.diameter/2);
      assert.equal(ray([x,z]).intersectObject(ground).length,0);
    }
    for(const sign of [-1,1]){
      const edge=model.point(landing+sign*passageWidth/2,rear);
      assert.deepEqual(edge,model.passage.at(sign===1?0:-1));
    }
    // Walk the centre of the floor, from the lift doors through the turn.
    const floor=link.getObjectByName('Mallon North landing');
    const bend=model.passage[1].map((v,i)=>(v+model.passage.at(-2)[i])/2);
    const steps=[[3.1,20],[6.4,18],bend,model.point(landing,rear)];
    for(let i=1;i<steps.length;i++)for(let j=0;j<30;j++){
      const pt=steps[i-1].map((v,k)=>v+(steps[i][k]-v)*j/30);
      assert.equal(ray(pt).intersectObject(ground).length,0);
      close(ray(pt).intersectObject(floor)[0].point.y,profile.deck);
    }
    for(const [length,z] of [[45,profile.trackZ],[26.5,profile.trackZ-profile.spacing]]){
      for(let x=-length+.1;x<length;x+=.5)for(const dz of [-2,0,2]){
        assert.equal(ray(model.point(x,z+dz)).intersectObject(ground).length,0);
      }
    }
  });
}
