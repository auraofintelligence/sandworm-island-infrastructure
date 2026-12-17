const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const T=require('../public/three.min.js');
const {northStation,northGround,northLink,landing,passageWidth}=require('../public/station-north.js');
const {mallonAxis}=require('../public/station-axis.js');
const {trace}=require('../public/tunnel-plan.js');
const {gumpiLoop}=require('../public/straddie-start.js');
const {profile}=require('../public/station-profile.js');
const {railway}=require('../public/station-rail.js');
const {centralStation,treePositions}=require('../public/station-central.js');
const {mallonRoute}=require('../public/mallon-route.js');
const {centralSite,studyCentre}=require('../public/mallon-layout.js');
const {stationFootprint,parkingAccess}=require('../public/mallon-future.js');
const {fitsRect}=require('../public/mallon-campus.js');

const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,`${a} vs ${b}`);
const station=northStation(T);
test('The Gumpi plan and earlier 492-space comparison have distinct destinations',()=>{
  const page=readFileSync(join(__dirname,'../public/gumpi-access.html'),'utf8');
  const station=page.match(/id="station-view-2"([\s\S]*?)<\/div><\/div>/)[1];
  assert.match(station,/class="go" href="gumpi-stations.html\?site=north&amp;alignment=central"/);
  assert.match(station,/alignment=shared-north">earlier 492-space layout/);
  assert.match(page,/Lot 2 on D90450/);
  assert.match(page,/B · North · 45,560 m²/);
});
test('The central North station, launch, solar car park and pod cameras share one frame',()=>{
  const route=mallonRoute(T,undefined,'central');
  const centre=centralStation(T,route),[east,south]=studyCentre(centralSite);
  const {plan,parking,guide}=centre;
  const x=plan.x+Math.cos(plan.angle)*plan.offset,z=plan.z-Math.sin(plan.angle)*plan.offset;
  assert.ok(fitsRect(centralSite,{...plan,x,z}));
  assert.deepEqual(plan,stationFootprint(centralSite,mallonAxis(T,route)));
  assert.ok(Number.isInteger(plan.spaces)&&plan.spaces>0);
  near(parking.position.x,east);near(parking.position.z,south);
  near(parking.rotation.y,Math.PI/4);near(centre.bearing,45);
  for(const name of ['Dunwich','Bummiera line','Airport line']){
    assert.ok(guide.getObjectByName(name).geometry.attributes.position.count>0);
  }
  const platform=new T.Group();
  centre.place(platform);
  const axis=mallonAxis(T,route),line=trace(T,route);
  for(const along of [-45,-21,0,21,45]){
    const rail=platform.localToWorld(new T.Vector3(along,0,profile.trackZ));
    const bay=parking.localToWorld(new T.Vector3(along,0,0));
    const [angle,,x,,z]=centre.camera([0,0,along,0,profile.trackZ,9]);
    near(x,rail.x);near(z,rail.z);near(angle,parking.rotation.y);
    near(rail.x,bay.x);near(rail.z,bay.z);
    const pin=line.sample(axis.at-along);
    near(pin.x,rail.x+centralSite.origin[0],.01);near(pin.z,rail.z+centralSite.origin[1],.01);
  }
});

test('The central North model leaves the solar parking area and each approach clear of trees',()=>{
  const {plan}=centralStation(T,mallonRoute(T,undefined,'central'));
  const trees=treePositions(plan),drives=parkingAccess(plan);
  assert.ok(trees.length>0);assert.ok(drives.length>=2);
  for(const [x,z] of trees){
    assert.ok(centralSite.fits(x,z,5,5));
    const u=(x-plan.x)*Math.cos(plan.angle)-(z-plan.z)*Math.sin(plan.angle);
    const v=(x-plan.x)*Math.sin(plan.angle)+(z-plan.z)*Math.cos(plan.angle);
    assert.ok(Math.abs(u-plan.offset)>=plan.width/2+5||Math.abs(v)>=plan.depth/2+5);
    for(const [a,b] of drives){
      const segment=new T.Line3(new T.Vector3(...a,0),new T.Vector3(...b,0));
      const tree=new T.Vector3(x,z,0);
      assert.ok(segment.closestPointToPoint(tree,true,new T.Vector3()).distanceTo(tree)>=9);
    }
  }
});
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
