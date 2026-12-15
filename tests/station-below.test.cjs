const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../public/three.min.js');
const {below} = require('../public/station-below.js');

test('station length sets passenger berths and pods remain separated through a cycle', () => {
  for (const [length, count, size] of [[24,2,3], [30,3,4.5], [40,4,6], [54,4,6]]) {
    const {platform,tick} = below(T,{name:'Junner Street',length});
    const cars = platform.children.filter(o => o.name.startsWith('Passenger pod '));
    assert.equal(cars.length,count);
    assert.ok(cars.every(o => o.visible && o.userData.dynamic));
    const berths = cars.map(o => o.position.x);
    assert.equal(berths[0],5-length/2);
    assert.equal(berths.at(-1),length/2-5);
    for (let time=0; time<=32; time+=.125) {
      tick(time);
      const visible = cars.filter(o => o.visible).map(o => o.position.x).sort((a,b)=>a-b);
      for (let i=1; i<visible.length; i++) assert.ok(visible[i]-visible[i-1]>size);
      cars.forEach(({position,children},i) => {
        assert.ok(Number.isFinite(position.x));
        assert.equal(position.y,-12);
        assert.equal(position.z,9);
        const doors = children.filter(o => o.name==='Sliding pod door');
        assert.equal(doors.length,2);
        if (position.x!==berths[i]) assert.equal(doors[1].position.x,.36);
      });
    }
    assert.deepEqual(cars.map(o => o.position.x),berths);
  }
});

test('lift gates stay within their housing and open only at the car landing', () => {
  const {shaft,tick} = below(T,{name:'One Mile',length:32});
  const lift = shaft.getObjectByName('Glass lift car');
  const gates = shaft.children.filter(o => o.name.endsWith('lift gate'));
  assert.equal(gates.length,4);
  for (let time=0; time<=28; time+=.25) {
    tick(time);
    assert.ok(lift.position.y>=-12 && lift.position.y<=0);
    if (time===0 || time===28) assert.equal(Math.abs(lift.position.y),0);
    if (time===14) assert.equal(lift.position.y,-12);
    for (const gate of gates) {
      const displacement = Math.abs(gate.position.x-lift.position.x);
      assert.ok(displacement+.409<=1.4);
      if (displacement>.416) assert.equal(Math.abs(gate.position.y-lift.position.y),0);
      if (time%14===0 && gate.position.y===lift.position.y) assert.ok(displacement>.95);
    }
  }
  const bounds = new T.Box3().setFromObject(shaft);
  assert.ok(bounds.min.x>=-3.6 && bounds.max.x<=3.25 && bounds.max.y<=3.25);
});
