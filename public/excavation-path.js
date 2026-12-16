// Route distances always start at the first editable point. Excavation distances
// start at the launch site. Keep the two measures separate, including at the seam.
export function excavationPath(route,southAt=null,northAt=null){
 const {points,path,length,loop}=route;
 const northIndex=points.findIndex(p=>/^Mallon Street(?: North)?(?: Park & Ride)?$/i.test(p.name));
 const southIndex=points.findIndex(p=>p.name==='Mallon Street South');
 const projected=at=>loop&&Number.isFinite(at)&&at>=0&&at<length;
 const hub=northIndex>=0||southIndex>=0;
 const south=hub&&(projected(southAt)||northIndex<0&&!projected(northAt));
 const index=hub?(south?southIndex:northIndex):0;
 const origin=index<0?(south?southAt:northAt):points[index]?.at??0;
 const name=south?'Mallon Street South':!hub?points[0]?.name||'First point':'Mallon Street North';
 // A works yard without a stop starts between editable points. Split that span for replay only,
 // preserving the drawn route length and the order across the seam.
 const start=loop&&origin>0?route.sample(origin):null;
 const ordered=start?[start,...path.filter(p=>p.at>origin),...path.filter(p=>p.at>0&&p.at<origin),start]:path;
 function drive(dir){
   const nodes=dir>0?ordered:ordered.slice().reverse();
   const limit=loop?length:dir>0?length-origin:origin;
   const trail=nodes.map((p,i)=>{
     const from=(p.at-origin)*dir;
     const distance=loop?(i===nodes.length-1?length:from<0?from+length:from):from;
     return {p,distance}
   }).filter(n=>n.distance>=0);
   const via=points.map(p=>({name:p.name,delta:(p.at-origin)*dir}))
     .map(s=>s.delta<0&&loop?{...s,delta:s.delta+length}:s)
     .filter(s=>s.name&&s.delta>0).sort((a,b)=>a.delta-b.delta)[0]?.name;
   return {dir,limit,trail,via}
 }
 const forward=drive(1),reverse=drive(-1);
 function face(side,metres){
   const distance=Math.max(0,Math.min(side.limit,metres));
   const raw=origin+side.dir*distance;
   const at=loop?(distance===length?origin:raw<0?raw+length:raw>=length?raw-length:raw):raw;
   const point=route.sample(at),ahead=at+side.dir*Math.min(3,length*.02);
   let next=route.sample(loop?(ahead+length)%length:ahead);
   if(next.at===point.at){
     const behind=route.sample(at-side.dir*.1);
     next={x:2*point.x-behind.x,z:2*point.z-behind.z,d:2*point.d-behind.d}
   }
   return {point,next,distance,dir:side.dir,trail:side.trail}
 }
 function faces(metres,mode,first=metres/2){
   if(!length)return [];
   const total=Math.max(0,Math.min(length,metres));
   if(!loop){
     if(!origin)return [face(forward,total)];
     if(origin===length)return [face(reverse,total)];
     // A loop opened in the editor has two distinct ends. Never draw a
     // fictitious closing chord between them.
     const a=Math.min(forward.limit,Math.max(total/2,total-reverse.limit));
     return [face(forward,a),face(reverse,total-a)]
   }
   if(mode==='both')return [face(forward,first),face(reverse,total-first)];
   return [face(mode==='reverse'?reverse:forward,total)]
 }
 return {index,origin,name,hub,south,marker:index<0?route.sample(origin):null,forward,reverse,faces}
}

// In the pilot the clock starts when casting begins. Count only installed
// rings. The two drives share one order, even when its ring count is odd.
export function installationClock(run){
 const width=run.p.width,events=run.faces.flatMap((times,i)=>times.map(t=>({t,i}))).sort((a,b)=>a.t-b.t);
 const first=[0];
 for(const event of events)first.push(first.at(-1)+(event.i===0?1:0));
 return {
   minutes:run.end,
   timeAt(m){return m<=0?0:events[Math.min(events.length,Math.ceil(m/width-1e-8))-1]?.t??0},
   firstAt(m){
     const n=Math.min(events.length,Math.floor(m/width));
     return first[n]*width+(events[n]?.i===0?m-n*width:0)
   },
   metresAt(minutes){
     let lo=0,hi=events.length;
     while(lo<hi){const mid=(lo+hi)>>1;if(events[mid].t<=minutes)lo=mid+1;else hi=mid}
     return lo*width
   },
   limit:run.limits.reduce((a,b)=>a[1]<b[1]?a:b)[0]
 }
}
