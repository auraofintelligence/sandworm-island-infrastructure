// Display only. The replay clock supplies all movement, including after a seek.
// No RPM calibration, equipment input or live machine state is inferred.
export function mountConsole(container){
 const panel=document.createElement('section');
 panel.className='automatic-console';
 panel.setAttribute('aria-label','Simulated automatic operation. Lamp colours identify systems.');
 panel.innerHTML=`
   <div class="head-speed">
     <span>Cutterhead speed</span>
     <div class="direction" role="img" aria-label="Illustrative dial. Speed varies on the clockwise side.">
       <span>CCW</span><i class="bezel"><i class="knob"></i></i><span>CW</span>
     </div>
   </div>
   <div class="drive-lamps">
     <span class="auto-mode">AUTO</span>
     <span><i></i>Main drive</span>
     <span><i></i>Prop pumps</span>
     <span><i></i>Screw pump</span>
     <span><i></i>Lube</span>
   </div>`;
 container.insertBefore(panel,container.querySelector('.history'));
 const knob=panel.querySelector('.knob'),lights=panel.querySelectorAll('.drive-lamps i');
 let previous;
 function update(elapsed){
   if(previous===elapsed)return;
   previous=elapsed;
   const a=elapsed*Math.PI/6;
   const angle=69+27*Math.sin(a)+8*Math.sin(3*a+.4);
   knob.style.transform='rotate('+angle.toFixed(2)+'deg)';
   lights.forEach((lamp,i)=>{
     lamp.style.opacity=(.87+.13*Math.cos(2*a-i*1.4)).toFixed(3)
   })
 }
 update(0);
 return update
}
