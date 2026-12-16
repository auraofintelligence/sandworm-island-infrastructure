import {staffEntry} from './mallon-modules.js';
// Repeating Brisbane-time roster illustration. One representative per watch.
// Positions are local metres, relative to the finished floor of the prefab.
export const shifts=[
 {name:'Day',start:360,colour:0xf3ae37,desk:1.82,change:-2.27},
 {name:'Evening',start:840,colour:0x21b69e,desk:3.36,change:-4.65},
 {name:'Night',start:1320,colour:0x5577de,desk:4.90,change:-2.27}
];
export const yearMinutes=365*1440;
const wrap=(t,n)=>t-n*Math.floor(t/n);
const ease=(k)=>{
 const u=Math.max(0,Math.min(1,k));
 return u*u*(3-2*u)
};
export function timeLabel(t){
 const m=Math.floor(wrap(t,1440));
 return [Math.floor(m/60),m%60].map(n=>String(n).padStart(2,'0')).join(':')
}
export function watch(t){
 const minute=wrap(t,1440),index=Math.floor(wrap(minute-360,1440)/480);
 const next=(index+1)%3,delta=wrap(t-360,480);
 const change=delta>=465,relief=delta<5;
 const lead=shifts[index].name,other=shifts[change?next:(index+2)%3].name;
 const note=delta<5?other+' signs off and leaves. '+lead+' has control.':
   delta<465?lead+' monitors the drive, liner stock and spoil return.':
   delta<468?other+' signs in at the rear staff entrance. '+lead+' stays on the controls.':
   delta<474?other+' uses the private changing area behind the screen.':
   delta<478?other+' joins '+lead+' at the consoles.':
   lead+' briefs '+other+' on open issues. Control passes at '+timeLabel(shifts[next].start)+'.';
 return {minute,index,next,change,relief,note,day:1+Math.floor(wrap(t,yearMinutes)/1440),
   light:Math.max(0,Math.min(1,.5+3*Math.cos((minute-720)*Math.PI/720)))}
}
// One track shared by arrival (played backwards) and sign-off. Pull the
// chair clear of the desk before standing, keep both ankles fixed as the
// hips move forward, then walk out sideways between the chair and desk.
export const docked=-.94;
function seat(t,x,elapsed){
 const typing=1-ease(elapsed/.3),slide=ease((elapsed-.3)/.4);
 const sit=1-ease((elapsed-.7)/.45);
 const chair=docked+.48*slide-.48*ease((elapsed-1.7)/.35);
 if(elapsed<=1.15)return {x,z:chair-.5*(1-sit),chair,yaw:Math.PI,
    seated:sit===1,sit,typing,phase:t*1.9};
 return {chair}
}

export function operator(t,{start,desk:x,change:c}){
 const m=wrap(t-start+15,1440)-15;
 if(m>=485)return null;
 const state=seat(t,x,Math.max(0,-2-m,m-480));
 if(state.sit!==undefined){
   // Both watches face each other briefly while the outgoing operator
   // retains the controls. Each operator looks towards the other desk.
   const lead=m>240,transfer=lead?m-480:m;
   if(transfer>=-1.8&&transfer<0){
     const other=shifts[(shifts.findIndex(s=>s.start===start)+(lead?1:2))%3];
     state.look=Math.sign(x-other.desk)*1.23*ease(Math.min(transfer+1.8,-transfer)/.5)
   }
   return state
 }
 // Stop the public trace at the outside of the door, then resume it
 // on the return trip. No animated person goes through the closed wall.
 const aisle=-4.08-(x-.59-c)/3.2;
 if(m>=-9&&m<aisle-1)return null;
 const {x:door,landing}=staffEntry;
 const path=m<0?[
  [-15,door,landing],[-14,door,-2.1],[-12,door,-2.1,-Math.PI/2],[-11,door,.08],
  [-10,c,.08],[-9,c,-.19],[aisle-1,c,-.19],[aisle,c,.08],
  [-4.08,x-.59,.08],[-3.7,x-.59,-.96],[-3.36,x,-.96],[-3.15,x,-.96,Math.PI]
 ]:[[481.15,x,-.96],[481.36,x,-.96,-Math.PI/2],[481.7,x-.59,-.96],
    [482.08,x-.59,.08],[483.5,door,.08],[485,door,landing]];
 let i=1;
 while(i<path.length-1&&m>=path[i][0])i++;
 const [a,u,v]=path[i-1],[b,p,q,angle]=path[i],k=(m-a)/(b-a),d=Math.hypot(p-u,q-v);
 const turn=!d&&q===-.96;
 let yaw=turn?(m<0?1+ease(k):2+ease(k))*Math.PI/2:angle??Math.atan2(p-u,q-v);
 // Ease around corners at the end of one step and the start of the next.
 // The chair turn above is already a separate, stationary manoeuvre.
 const j=k<.5?i-1:i+1;
 if(!turn&&j>0&&j<path.length&&!(path[j-1][2]===-.96&&path[j][2]===-.96&&path[j][1]===path[j-1][1])){
   const [,X,Z,A]=path[j],bearing=A??Math.atan2(X-path[j-1][1],Z-path[j-1][2]);
   const delta=bearing-yaw;
   yaw+=.5*Math.atan2(Math.sin(delta),Math.cos(delta))*ease(1-5*Math.min(k,1-k))
 }
 return {x:u+(p-u)*k,z:v+(q-v)*k,yaw,chair:state.chair,
   walk:d?ease(Math.min(k,1-k)*5):0,phase:k*d*5.9,brief:d||turn?0:.55*ease(Math.min(k,1-k)*5)}
}
// Slow down for the change, then compress the rest of the eight-hour watch.
// Stop exactly at a speed boundary even if a render frame straddles it.
export function advanceWatch(t,seconds,repeatChange=false){
 if(seconds<=0)return wrap(t,yearMinutes);
 // Convert the current watch to elapsed wall seconds before advancing. This
 // avoids fractional remainders stranding a frame on a rate boundary.
 const phase=wrap(t-345,480),start=t-phase;
 const slow=20/.4,period=repeatChange?slow:slow+460/24;
 const offset=phase<20?phase/.4:repeatChange?0:slow+(phase-20)/24;
 const elapsed=offset+seconds,cycles=Math.floor((elapsed+1e-8)/period);
 const local=Math.max(0,elapsed-cycles*period);
 if(!repeatChange&&Math.abs(local-slow)<1e-7)return wrap(start+cycles*480+20,yearMinutes);
 const minutes=local<=slow?local*.4:20+(local-slow)*24;
 // Snap small accumulated frame drift at exact minute ticks, even late in
 // the year when the fractional precision of the running clock is lower.
 const tick=Math.round(minutes);
 const exact=seconds>1e-6&&Math.abs(tick-minutes)<1e-7?tick:minutes;
 return wrap(start+(repeatChange?0:cycles*480)+exact,yearMinutes)
}
