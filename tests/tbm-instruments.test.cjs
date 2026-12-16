const {test}=require('node:test');
const assert=require('node:assert/strict');
const {instrumentFrame,instruments}=require('../public/tbm-instruments.js');
const {duration}=require('../public/mallon-story.js');
const mean=arr=>Math.round(arr.reduce((a,b)=>a+b,0)/arr.length);

test('Each cutter gauge matches its three sensors and both traces show changing means',()=>{
 const distinct=[new Set(),new Set()];
 for(let t=0;t<=duration;t+=.125){
   const {face,hydraulic,average,peak,levels}=instrumentFrame(t);
   assert.equal(face.length,12);
   assert.equal(hydraulic.length,8);
   assert.ok([...face,...hydraulic].every(v=>Number.isInteger(v)&&v>=0&&v<=100));
   for(let i=0;i<4;i++){
     const quarter=face.slice(3*i,3*i+3);
     assert.equal(average[i],mean(quarter));
     assert.equal(peak[i],Math.max(...quarter))
   }
   assert.deepEqual(levels,[mean(face),mean(hydraulic)]);
   levels.forEach((v,i)=>distinct[i].add(v))
 }
 assert.ok(distinct.every(s=>s.size>10))
});

function canvas(w,h){
 const labels=[],rows=[],traces=[];
 let path=[],description;
 const ctx={
   setTransform(){labels.length=0;rows.length=0;traces.length=0},
   createLinearGradient(){return {addColorStop(){}}},
   fillRect(x,y,dx,dy){
     if(this.fillStyle==='#25343e'||String(this.fillStyle).startsWith('rgba(255,190,115,'))rows.push(this.fillStyle)
   },
   beginPath(){path=[]},arc(){},fill(){},save(){},restore(){},translate(){},rotate(){},
   moveTo(x,y){path.push([x,y])},lineTo(x,y){path.push([x,y])},stroke(){if(path.length)traces.push(path)},
   fillText(value,x,y){
     assert.ok(x>=0&&x<=w&&y>=0&&y<=h);
     labels.push(value)
   }
 };
 return {clientWidth:w,clientHeight:h,getContext:()=>ctx,labels,rows,traces,setAttribute(key,value){description=value},describe:()=>description}
}

test('Pausing, seeking and restarting reproduce both displays without adding future readings',()=>{
 for(const [w,h] of [[296,166],[485,238],[750,238]]){
   const a=canvas(w,h),b=canvas(w,h),c=canvas(w,58),paint=instruments(a,b,c);
   paint(0);
   assert.equal(b.rows.length,64);
   assert.equal(b.rows.filter(c=>c==='#25343e').length,56);
   paint(15.3);
   assert.equal(b.rows.filter(c=>c==='#25343e').length,0);
   assert.equal(c.traces.length,2);
   assert.equal(c.traces[0].length,121);
   assert.notDeepEqual(...c.traces);
   const read=()=>JSON.stringify([a.labels,b.labels,b.rows,c.traces,a.describe(),b.describe(),c.describe()]);
   const frame=read();
   paint(15.3);assert.equal(read(),frame);
   paint(17);assert.notEqual(read(),frame);
   paint(15.3,true);assert.equal(read(),frame);
   paint(0,true);assert.equal(b.rows.filter(c=>c==='#25343e').length,56)
 }
});
