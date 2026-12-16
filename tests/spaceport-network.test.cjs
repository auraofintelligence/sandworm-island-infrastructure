const assert=require('node:assert/strict');
const test=require('node:test');
const {pointAt}=require('../public/spaceport.js');
const {networkMap,destinations}=require('../public/spaceport-network.js');
const ids=destinations.map(d=>d.id);
function fixture(w,h){
 const labels=[],text=[],paths=[],guides=[],attributes={};
 let path=[],dash=[];
 const ctx={
   createLinearGradient(){return {addColorStop(){}}},
   measureText(name){return {width:name.length*parseFloat(this.font.split(' ')[1])*.59}},
   beginPath(){path=[]},setLineDash(a){dash=a},
   moveTo(x,y){path.push([x,y])},lineTo(x,y){path.push([x,y])},
   stroke(){
     if(dash[0]===6&&this.lineWidth===1.7)paths.push(path);
     else if(dash.length)guides.push(path)
   },
   arc(){},setTransform(){},fill(){},fillRect(){},
   roundRect(x,y,width,height){labels.push({x,y,width,height})},
   fillText(name){text.push(name)}
 };
 const canvas={clientWidth:w,clientHeight:h,getContext:()=>ctx,setAttribute:(k,v)=>attributes[k]=v};
 const map=networkMap(canvas);
 return {map,canvas,labels,text,paths,guides,attributes}
}

test('Regional choices match the seven passenger-study exclusions and remain neutral by default',()=>{
 assert.deepEqual(destinations.map(p=>p.name),['Sunshine Coast','Gold Coast','Brisbane','Toowoomba','Straddie','Moreton Island','SMBI']);
 assert.equal(new Set(ids).size,7);
 for(const {point:[lon,lat]} of destinations)assert.ok(lon>151&&lon<154&&lat>-29&&lat< -26);
 const {map,paths,attributes,text}=fixture(460,360);
 map.draw(null,ids);
 assert.equal(paths.length,0);
 assert.ok(!text.includes('Spaceport idea'));
 assert.match(attributes['aria-label'],/No island position/);
 map.destroy()
});
test('The shoreline arc spans north to east without an outer boundary or preselected links',()=>{
 const {map,paths,guides,attributes}=fixture(640,480);
 map.draw(pointAt(40.45,33.736));
 assert.equal(paths.length,0);
 assert.match(attributes['aria-label'],/north to east/);
 assert.match(attributes['aria-label'],/No destinations selected/);
 assert.equal(guides.length,1);
 const arc=guides[0],dx=arc.at(-1)[0]-arc[0][0],dy=arc.at(-1)[1]-arc[0][1];
 assert.ok(dx>0&&dy>0&&Math.abs(dx/dy-1)<.01);
 assert.ok(arc.every(([x,y],i)=>i===0||(x>arc[i-1][0]&&y>arc[i-1][1])));
 map.destroy()
});
test('Selected links have one common island end and are removed when the island is cleared',()=>{
 const {map,paths,attributes}=fixture(640,480);
 const island=pointAt(58,53);
 map.draw(island,['brisbane','smbi','smbi','unknown']);
 assert.equal(paths.length,2);
 assert.deepEqual(paths[0][0],paths[1][0]);
 assert.notDeepEqual(paths[0][1],paths[1][1]);
 assert.ok(paths.every(p=>p.length===2));
 assert.match(attributes['aria-label'],/Brisbane, SMBI/);
 paths.length=0;
 map.draw(null,['brisbane']);
 assert.equal(paths.length,0);
 map.destroy();map.draw(island,ids);
 assert.equal(paths.length,0)
});
test('Mobile, square and landscape maps keep all names visible without overlapping',()=>{
 for(const [w,h] of [[300,225],[300,300],[300,460],[460,340],[710,540],[1000,680]]){
   for(const km of [40,40.45,60,85])for(const bearing of [0,22.6,33.736,65,90]){
     const {map,text,labels,paths}=fixture(w,h);
     map.draw(pointAt(km,bearing),ids);
     assert.equal(paths.length,7);
     assert.equal(labels.length,10);
     for(const name of [...destinations.map(d=>d.name),'Point Lookout','40 km','Spaceport idea'])assert.ok(text.includes(name));
     for(const [i,a] of labels.entries()){
       assert.ok(a.x>=0&&a.y>=0&&a.x+a.width<=w&&a.y+a.height<=h);
       for(const b of labels.slice(i+1))assert.ok(a.x+a.width<=b.x||a.y+a.height<=b.y||b.x+b.width<=a.x||b.y+b.height<=a.y)
     }
     map.destroy()
   }
 }
});
