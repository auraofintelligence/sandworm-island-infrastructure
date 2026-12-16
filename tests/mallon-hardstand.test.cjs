const test=require('node:test');
const assert=require('node:assert/strict');
const T=require('../public/three.min.js');
const {createCampus}=require('../public/mallon-campus.js');
const {entryPlan,rear}=require('../public/mallon-entry.js');
const {mallonRoute,mallonDatum}=require('../public/mallon-route.js');
const {northSite,southSite}=require('../public/mallon-layout.js');

function interior({x,z,width,depth,angle=0}){
 const u=Math.cos(angle),v=Math.sin(angle);
 return (X,Z)=>Math.abs((X-x)*u-(Z-z)*v)<width/2-.00005&&
   Math.abs((X-x)*v+(Z-z)*u)<depth/2-.00005
}

for(const site of [northSite,southSite]){
 const south=!!site.compact;
 for(const option of south?['original','south','both']:['original','shared-north','north','south','both']){
   test(site.name+' '+option+' leaves the plant, assembly shed and EV path clear',()=>{
     const route=mallonRoute(T,undefined,option);
     const e=entryPlan(site,rear(mallonDatum(T,route,south),south),5,option);
     const plan=createCampus(T,new T.Group(),e.hub.x,e.hub.z,5,e.site,[e.bed],site,e.pins);
     const mesh=plan.root.getObjectByName('Compacted hardstand and gravel shoulders');
     const {position:p,color}=mesh.geometry.attributes,indices=mesh.geometry.index.array;
     const excluded=[e.bed,...e.site.lanes,...plan.occupied,...plan.solar].map(interior);
     let high=-Infinity,low=Infinity;
     assert.ok(mesh.material.map&&color.count===p.count);
     for(let i=0;i<p.count;i++){
       const x=p.getX(i),z=p.getZ(i),y=p.getY(i)+plan.root.position.y;
       assert.ok(site.fits(x,z,0,0));
       assert.ok(!excluded.some(blocked=>blocked(x,z)));
       high=Math.max(high,y);
       low=Math.min(low,y)
     }
     assert.ok(low>0&&low<.04&&high>.34&&high<=.35,'Shoulders descend to the ground below the EV surface');
     for(let i=0;i<indices.length;i+=3){
       const a=indices[i],b=indices[i+1],c=indices[i+2];
       const x=p.getX(a),z=p.getZ(a);
       assert.ok((p.getX(c)-x)*(p.getZ(b)-z)>(p.getX(b)-x)*(p.getZ(c)-z),'Upward facing triangles');
       const X=(x+p.getX(b)+p.getX(c))/3,Z=(z+p.getZ(b)+p.getZ(c))/3;
       assert.ok(!excluded.some(blocked=>blocked(X,Z)),'No triangles bridge a reserved opening')
     }
     const ray=new T.Raycaster();
     for(const {x,z} of [...plan.roads,...plan.zones]){
       ray.set(new T.Vector3(x,1,z),new T.Vector3(0,-1,0));
       const hit=ray.intersectObject(mesh);
       assert.ok(hit.length>0&&Math.abs(hit[0].point.y+plan.root.position.y-high)<.001,'Connected, level traffic surface')
     }
   })
 }
}
