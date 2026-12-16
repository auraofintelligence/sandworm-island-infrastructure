const {test}=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {crewPod}=require('../public/smbi-crew.js');
const {section}=require('../public/brisbane-links.js');

function close(actual,expected,eps=.001){
  assert.ok(Math.abs(actual-expected)<eps,actual+' vs '+expected);
}
function model(r=1500,length=6700){
  const root=new T.Group(),pod=crewPod(T,root,r,length);
  root.updateMatrixWorld();
  return {root,pod,shell:pod.getObjectByName('D shell')};
}
function surface(parent,from,axis){
  const ray=new T.Raycaster(new T.Vector3(...from),new T.Vector3(...axis));
  return ray.intersectObject(parent,true)[0];
}

test('The swept carriage stays in one half, including the two end stations',()=>{
  for(const r of [1350,1500]){
    const L=6700,{root,pod}=model(r,L);
    const half=pod.userData.length/2;
    close(half,1800);
    const bounds=new T.Box3().setFromObject(pod);
    close(bounds.min.z,-half);close(bounds.max.z,half);close(bounds.min.x,100);
    const pt=new T.Vector3();
    for(const z of [half-L/2,0,L/2-half]){
      pod.position.z=z;pod.userData.roll(z);root.updateMatrixWorld();
      let minX=Infinity,maxRadius=0,maxZ=0;
      root.traverse(mesh=>{
        if(!mesh.isMesh)return;
        const points=mesh.geometry.attributes.position;
        for(let i=0;i<points.count;i++){
          pt.fromBufferAttribute(points,i).applyMatrix4(mesh.matrixWorld);
          minX=Math.min(minX,pt.x);maxZ=Math.max(maxZ,Math.abs(pt.z));
          maxRadius=Math.max(maxRadius,Math.hypot(pt.x,pt.y));
        }
      });
      close(minX,100);close(maxRadius,r);close(maxZ,L/2);
    }
  }
  assert.throws(()=>model(1349),RangeError);
});

test('The paired Brisbane right-side contacts match at both roller stations',()=>{
  for(const [r,cut] of [[1350,3],[1500,3.3]]){
    const {root,pod}=model(r);
    const {contacts,p}=section({cut});
    const guides=root.children.filter(group=>group!==pod);
    assert.equal(guides.length,3);
    const trucks=pod.children.filter(group=>group.name==='Roller carriage');
    assert.equal(trucks.length,6);
    pod.position.z=780;pod.userData.roll(780);root.updateMatrixWorld();
    for(const [i,guide] of guides.entries()){
      const {nx,ny}=contacts[1][i],track=guide.getObjectByName('Running face');
      const axis=new T.Vector3(nx,ny,0);
      const face=new T.Vector3(-.5,0,0).applyMatrix4(track.matrixWorld);
      close(face.z,0);close(face.dot(axis),r-26.4);
      if(i===1)close(face.x,pod.userData.sideRailX);
      const pair=trucks.filter(t=>t.rotation.z===guide.rotation.z);
      assert.equal(pair.length,2);
      assert.ok(pair[0].position.z<0&&pair[1].position.z>0);
      for(const truck of pair){
        const wheel=truck.getObjectByName('Roller');
        const centre=wheel.getWorldPosition(new T.Vector3());
        close(centre.z,780+truck.position.z);
        close(centre.dot(axis)+wheel.geometry.parameters.radiusTop,face.dot(axis));
        const hit=surface(pod.getObjectByName('D shell'),[r*nx,r*ny,centre.z],[ -nx,-ny,0 ]);
        close(hit.point.dot(axis),1000*p,.16);
        assert.equal(hit.object.material.transparent,false);
      }
    }
  }
});

test('The chord has two shut doors, the curved side is glazed and each end is sealed',()=>{
  const {shell}=model(1350);
  for(const sign of [-1,1]){
    const door=surface(shell,[0,380,220*sign],[1,0,0]);
    assert.equal(door.object.name,'Door glass');
    assert.equal(door.object.parent.name,'Closed sliding door');
    assert.equal(door.object.material.transparent,true);
    close(surface(shell,[0,-340,220*sign],[1,0,0]).point.x,100);
    const screen=surface(shell,[550,300,sign*1900],[0,0,-sign]);
    assert.equal(screen.object.name,'Windscreen');
    assert.equal(screen.object.parent.name,'Sealed end');
    close(sign*screen.point.z,1777);
    close(sign*surface(shell,[550,-720,sign*1900],[0,0,-sign]).point.z,1780);
  }
  for(const z of [-1530,-1120,-470,0,467,945,1530]){
    for(const y of [-800,-370,290,520,1030]){
      const hit=surface(shell,[1550,y,z],[-1,0,0]);
      close(Math.hypot(hit.point.x,y),1230,.10);
    }
  }
});

test('The two technicians and tool cases are visible from the open side',()=>{
  const {root,pod}=model();
  const seats=pod.children.filter(group=>group.name==='Crew station');
  assert.equal(seats.length,2);
  for(const seat of seats){
    for(const name of ['Hard hat','Tool case','Diagnostic tablet','Service spanner']){
      const target=seat.getObjectByName(name).getWorldPosition(new T.Vector3());
      const hit=surface(root,[1600,target.y,target.z],[-1,0,0]);
      assert.equal(hit.object.name,'Panoramic glazing',name);
      assert.equal(hit.object.material.transparent,true);
      assert.ok(hit.object.material.opacity<.4);
    }
    const b=new T.Box3().setFromObject(seat.getObjectByName('Seated technician'));
    close(b.min.y,-720);
    assert.ok(b.max.y>700&&b.max.y<900);
  }
});
