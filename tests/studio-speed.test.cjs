const {test}=require('node:test');
const assert=require('node:assert/strict');
const {service,sizes,shuttleMotion}=require('../public/pod-service.js');
const route={length:5000,path:[],sample:()=>({d:0})};
const trip=(speed,start=0,end=3000,loop=false,aux=2)=>service({...route,loop},{at:start},{at:end},
  {...sizes[6],people:8,rider:85,speed,rolling:.005,regen:50,aux});
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);

test('Express cruise uses km/h throughout the range, including the 36 km/h baseline',()=>{
  for(const k of [1,20,36,60,80,100,120]){
    const q=trip(k),{ride,cycle}=q.timing;
    const mid=shuttleMotion(q,route.length,ride/2,false);
    close(mid.speed*3.6,k);
    close(mid.at,1500);
    close(ride,3000/(k/3.6)+k/3.6);
    close(cycle,2*(ride+15));
    close(q.kWh-trip(k,0,3000,false,0).kWh,2*cycle/3600);
  }
});

test('A short run brakes before reaching the selected speed and waits at each end',()=>{
  const q=trip(100,500,400);
  const at=t=>shuttleMotion(q,route.length,t,false);
  close(q.timing.ride,20);
  close(at(5).at,487.5);
  close(at(10).speed,10);
  close(at(15).speed,5);
  close(at(25).at,400);
  close(at(30).speed,0);
  close(at(40).at,412.5);
  close(at(65).at,500);
  close(at(70).speed,0);
  close(at(75).at,487.5);
});

test('Express shuttles cross the loop boundary on the shortest route in either direction',()=>{
  for(const [start,end] of [[4500,500],[500,4500]]){
    const q=trip(100,start,end,true);
    const at=t=>shuttleMotion(q,route.length,t,true);
    close(q.loaded,1000);
    close(at(q.timing.ride/2).at,0);
    close(at(q.timing.ride+1).at,end);
    close(at(q.timing.cycle-1).at,start);
  }
});
