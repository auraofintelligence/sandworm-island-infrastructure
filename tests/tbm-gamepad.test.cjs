const test=require('node:test'),assert=require('node:assert/strict');
const {replayPad}=require('../public/tbm-gamepad.js');
test('Replay accepts a single action per press, ignores held buttons and re-arms on reconnect',()=>{
 const read=replayPad();
 const pad=(...ids)=>({index:0,mapping:'standard',buttons:Array.from({length:16},(_,i)=>({pressed:ids.includes(i)}))});
 assert.deepEqual(read(pad(0)),[]);
 for(const [i,action] of [[0,'play'],[1,'wall'],[2,'zoom'],[3,'reset'],[4,'prev'],[5,'next'],[9,'tour'],[14,'prev'],[15,'next']]){
   assert.deepEqual(read(pad()),[]);
   assert.deepEqual(read(pad(i)),[action]);
   assert.deepEqual(read(pad(i)),[])
 }
 assert.deepEqual(read(null),[]);assert.deepEqual(read(pad(0)),[]);
 assert.deepEqual(read({...pad(2),mapping:''}),[])
});
