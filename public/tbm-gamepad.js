// Browser-standard gamepads only. These actions affect the local replay.
export function replayPad(){
 let last=[],index=null;
 return function poll(pad){
   if(!pad||pad.mapping!=='standard'||pad.connected===false){
     last=[];index=null;return []
   }
   const next=pad.buttons.map(b=>b.pressed);
   if(index!==pad.index){index=pad.index;last=next;return []}
   const down=i=>next[i]&&!last[i];
   const actions=[];
   if(down(4)||down(14))actions.push('prev');
   if(down(5)||down(15))actions.push('next');
   if(down(0))actions.push('play');
   if(down(1))actions.push('wall');
   if(down(2))actions.push('zoom');
   if(down(3))actions.push('reset');
   if(down(9))actions.push('tour');
   last=next;
   return actions
 }
}
export function controller(onAction,onPresence){
 const sample=replayPad();
 let active=false;
 return function poll(enabled){
   let pad;
   try{
     if(enabled)pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected&&p.mapping==='standard')
   }catch{/* Gamepad API may be unavailable in an embedded viewer. */}
   if(active!==!!pad){active=!!pad;onPresence(active)}
   for(const id of sample(pad))onAction(id)
 }
}
