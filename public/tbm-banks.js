// Camera numbers stay the same in every bank. Lining spans both the
// close-up pickup rig and the longer cutaway sequence.
const banks=[
 ['All','01–24',()=>true],
 ['Tunnel','01–09',n=>n<=9],
 ['Yard','10–13',n=>n>=10&&n<=13],
 ['Cutaway','14–24',n=>n>=14],
 ['Lining','11 feeds',n=>(n>=2&&n<=5)||(n>=16&&n<=22)]
];

export function mountBanks(angles){
 const feeds=Array.from(angles.querySelectorAll('.cam'));
 const bar=document.createElement('div');
 bar.className='feed-banks';
 bar.setAttribute('role','group');
 bar.setAttribute('aria-label','Filter cameras');
 angles.before(bar);
 let bank=0,current=-1,wall=false;
 const buttons=banks.map(([label,range],i)=>{
   const button=document.createElement('button'),hint=document.createElement('small');
   button.type='button';
   button.setAttribute('aria-controls',angles.id);
   hint.textContent=range;
   button.append(label,hint);
   if(label==='Lining')button.title='Cameras 02–05 and 16–22';
   button.onclick=()=>{filter(i);reveal()};
   bar.append(button);
   return button
 });
 function filter(i){
   bank=i;
   const [label,,includes]=banks[i];
   angles.dataset.bank=label.toLowerCase();
   buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
   feeds.forEach((feed,index)=>feed.hidden=!includes(index+1));
   angles.scrollTop=0
 }
 // Only move the thumbnail strip. A tour cut must never scroll the page,
 // take keyboard focus, or interrupt someone browsing a filtered wall.
 function reveal(){
   const feed=feeds[current];
   if(wall||!feed||feed.hidden||angles.scrollHeight<=angles.clientHeight)return;
   const area=angles.getBoundingClientRect(),tile=feed.getBoundingClientRect();
   if(tile.top<area.top)angles.scrollTop+=tile.top-area.top-3;
   else if(tile.bottom>area.bottom)angles.scrollTop+=tile.bottom-area.bottom+3
 }
 filter(0);
 return (index,isWall)=>{
   if(current===index&&wall===isWall)return;
   const changed=index!==current;
   current=index;wall=isWall;
   // Keep a manually chosen camera reachable after arrow/gamepad navigation.
   // Automatic cuts leave the user's bank in place.
   // The controller applies the wall class and tour state after this call.
   queueMicrotask(()=>{
     if(index!==current||isWall!==wall)return;
     if(changed&&!wall&&bank&&feeds[index]?.hidden&&
        document.getElementById('tour')?.getAttribute('aria-pressed')!=='true')filter(0);
     reveal()
   })
 }
}
