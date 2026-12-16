const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {northStation,northGround,northLink,landing,passageWidth}=require('../public/station-north.js');
const {mallonAxis}=require('../public/station-axis.js');
const {trace}=require('../public/tunnel-plan.js');
const {gumpiLoop}=require('../public/straddie-start.js');
const {profile}=require('../public/station-profile.js');
const {railway}=require('../public/station-rail.js');

const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,`${a} vs ${b}`);
const station=northStation(T);
test('Mallon North follows the Dunwich through line, +X towards Yuli-Moopi',()=>{
  const line=gumpiLoop(), route=trace(T,line);
  const i=line.points.findIndex(p=>p.name.startsWith('Mallon'));
  const {x,z,at}=route.anchors[i];
  const axis=mallonAxis(T,line);
  near(axis.x,x);near(axis.z,z);
  near(axis.bearing,21.67,.02);
  near(mallonAxis(T,{...line,points:line.points.reverse()}).yaw,axis.yaw);
  const [u,v]=station.point(0);
  for(const t of [-21,21]){
    const [a,b]=station.point(t);
    const pin=route.sample(at-t);
    // A straight boarding section approximates the curve within half a metre.
    assert.ok(Math.hypot(a-u-pin.x+x,b-v-pin.z+z)<.5);
  }
});

test('The platform passage meets both edges and the angled cut clears both bores',()=>{
  const g=new T.Group();
  northLink(T,g,station);
  const rear=profile.trackZ-profile.spacing-profile.platformWidth/2;
  for(const sign of [-1,1]){
    const edge=station.point(landing+sign*passageWidth/2,rear);
    assert.deepEqual(edge,station.passage.at(sign===1?0:-1));
  }
  const ground=new T.Group();
  northGround(T,ground,new T.MeshBasicMaterial({side:T.DoubleSide}),68.66,-97.2,station);
  ground.updateMatrixWorld(true);
  const probe=(x,z)=>new T.Raycaster(new T.Vector3(x,0,z),new T.Vector3(0,-1,0)).intersectObject(ground).length;
  assert.ok(probe(-24,-40));
  assert.equal(probe(3.1,17.2),0);
  for(let x=-44.9;x<45;x+=.4){
    for(const bore of [profile.trackZ,profile.trackZ-profile.spacing]){
      if(bore!==profile.trackZ&&Math.abs(x)>26.5)continue;
      for(const side of [-2,0,2])assert.equal(probe(...station.point(x,bore+side)),0);
    }
  }
});

test('Cameras, bore cut and moving pods stay in the same frame as the rails',()=>{
  const old=global.document;
  global.document={createElement:()=>({getContext:()=>({
    fillRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},arc(){},fill(){},
    createRadialGradient:()=>({addColorStop(){}})
  })})};
  try{
    const platform=new T.Group(),below=new T.Group();
    below.add(platform);
    const tick=railway(T,platform,'north',()=>{},below);
    station.place(platform);
    const cut=new T.Plane(new T.Vector3(-1,0,0),21.32).applyMatrix4(platform.matrix);
    for(const x of [-45,0,21.32,45]){
      const p=platform.localToWorld(new T.Vector3(x,0,profile.trackZ));
      const [angle,,east,,south]=station.camera([Math.PI/2,0,x,0,profile.trackZ,10]);
      near(east,p.x);near(south,p.z);
      near(cut.distanceToPoint(p),21.32-x);
      near(Math.sin(angle),-cut.normal.x);near(Math.cos(angle),-cut.normal.z);
    }
    for(const count of [1,2,3,4]){
      const phases=[-11,0,11];
      const travel=phases.map(t=>{
        tick(t,count);
        const pods=platform.children.filter(p=>p.visible&&p.name.startsWith('Autonomous pod'));
        assert.equal(pods.length,count);
        return pods.map(pod=>{
          const p=pod.getWorldPosition(new T.Vector3());
          const [x,z]=station.point(pod.position.x);
          near(p.x,x);near(p.z,z);near(p.y,profile.deck);
          return p;
        });
      });
      for(let i=0;i<count;i++)for(let j=1;j<phases.length;j++){
        const {x,z}=travel[j][i],prior=travel[j-1][i];
        assert.ok(x>prior.x&&z<prior.z);
      }
    }
  }finally{
    if(old===undefined)delete global.document;else global.document=old;
  }
});
