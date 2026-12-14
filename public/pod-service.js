import {sweptFit} from './station-sweep.js?v=pods';
import {profile} from './station-profile.js';

// Trial inputs, not measured specifications. The operator may vary mass and
// usable seats independently of length in Studio.
export const sizes={
  3:{seats:4,empty:1500},4.5:{seats:6,empty:2000},6:{seats:8,empty:2500}
};
export function podBend(length,radius,bore=profile.diameter){
  if(radius<=length/2||!Number.isFinite(radius))return null;
  return sweptFit({width:profile.trainWidth,height:profile.trainHeight,radius:bore/2},
    radius,.7*length,profile.trainHeight/2,length)
}
// The first vehicle reaches the far berth first. Overlapping dwell times
// permit the four existing doors to serve separate vehicles.
export function berthState(time,count,index){
  const order=[1,2,0,3].slice(0,count).sort((a,b)=>b-a);
  const rank=order.indexOf(index);
  if(rank<0)return null;
  const phase=((time+16-(rank-(count-1)/2)*1.8)%32+32)%32-16;
  const moving=Math.max(0,Math.abs(phase)-5);
  const offset=Math.sign(phase)*.6*moving*moving;
  const k=Math.min(1,Math.max(0,(4.6-Math.abs(phase))/1.1));
  return {offset,door:k*k*(3-2*k)}
}

// Only a loop joins the end of the line back to its start.
export function shuttlePosition(trip,length,phase,loop=true){
  const span=trip.loaded,cycle=phase%(2*span);
  const outbound=cycle<span;
  const offset=outbound?cycle:2*span-cycle;
  const distance=trip.start+trip.dir*offset;
  const at=loop?(distance+length)%length:Math.max(0,Math.min(length,distance));
  return {at,dir:outbound?trip.dir:-trip.dir,offset}
}

// The electricity estimate assumes an empty return on the same path.
export function service(route,from,to,settings){
  const {people,seats,empty,rider,speed,regen,rolling,aux}=settings;
  if(!route.length||!from||!to||from.at===to.at||seats<=0||speed<=0||
    ![people,seats,empty,rider,speed,regen,rolling,aux].every(Number.isFinite))return null;
  const direct=Math.abs(to.at-from.at);
  const wrap=route.loop&&direct>route.length/2;
  const loaded=wrap?route.length-direct:direct;
  const dir=Math.sign(to.at-from.at)*(wrap?-1:1);
  const back=loaded;
  if(loaded<=0||back<=0)return null;
  const runs=Math.ceil(people/seats),waves=Math.ceil(runs/4);
  const v=speed/3.6,a=1,eff=.85;
  // Symmetric acceleration/coast/brake. Integrate each sampled slope
  // separately so a lower destination does not cancel an uphill return.
  function travel(start,distance,direction,mass){
    const peak=Math.min(v,Math.sqrt(distance*a)),ramp=peak**2/(2*a);
    const seconds=distance/peak+peak/a+15;
    const cuts=[0,ramp,distance-ramp,distance];
    for(const p of route.path){
      let d=(p.at-start)*direction;
      if(d<0&&route.loop)d+=route.length;
      if(d>0&&d<distance)cuts.push(d)
    }
    cuts.sort((x,y)=>x-y);
    const depth=d=>{
      const at=start+direction*d;
      return route.sample(route.loop?(at+route.length)%route.length:at).d
    };
    const speed2=d=>Math.max(0,Math.min(peak**2,2*a*d,2*a*(distance-d)));
    let joules=0;
    for(let i=1;i<cuts.length;i++){
      const u=cuts[i-1],w=cuts[i],step=w-u;
      if(!step)continue;
      const kinetic=.5*mass*(speed2(w)-speed2(u));
      const work=kinetic+mass*9.81*(depth(u)-depth(w)+rolling*step)
        +.5*1.2*1.4*step*(speed2(w)+speed2(u))/2;
      joules+=work>0?work/eff:work*regen/100
    }
    return joules/3600000+aux*seconds/3600
  }
  const home=travel(to.at,back,-dir,empty);
  const cycle=n=>travel(from.at,loaded,dir,empty+n*rider)+home;
  const full=Math.floor(people/seats),rest=people%seats;
  const kWh=full*cycle(seats)+(rest?cycle(rest):0);
  const extra=waves*4-runs;
  return {start:from.at,dir,runs,waves,loaded,back,kWh,fixed:kWh+extra*cycle(0),
    emptyKm:runs*back/1000,vehicleKm:runs*(loaded+back)/1000,
    tonneKm:(runs*empty*(loaded+back)+people*rider*loaded)/1e6}
}
