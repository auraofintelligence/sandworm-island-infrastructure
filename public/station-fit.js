import {profile} from './station-profile.js';

// Dimensions in metres, measured inside the lining. Before running margins,
// a centred rectangle fits exactly when its diagonal equals the clear diameter.
const sizes={
  shuttle:[profile.trainWidth,profile.trainHeight,'Passenger shuttle'],
  standard:[2.438,2.591,'Standard container'],
  high:[2.438,2.896,'High cube']
};
export function tunnelFit(vehicle='shuttle',diameter=profile.diameter,skate=profile.carrier){
  const [width,body,name]=sizes[vehicle];
  const carrier=vehicle==='shuttle'?0:skate;
  const height=body+carrier,diagonal=Math.hypot(width,height);
  return {width,body,name,carrier,height,diagonal,radius:diameter/2,delta:diameter-diagonal};
}

// Both sections share the same scale, 100 drawing units per metre.
function diagram(canvas,fit,train){
  const c=canvas.getContext('2d'),{width,height,carrier,radius,delta}=fit;
  const w=width*100,h=height*100,r=radius*100,pr=profile.diameter*50;
  const deck=profile.platformWidth*100,y=profile.floorDrop*100,top=y-profile.ceiling*100;
  const cw=Math.sqrt(pr*pr-top*top),col=delta>=0?'#9df7d9':'#ff9b75',tau=Math.PI*2;
  function box(x,y,w,h,fill,rad=0){
    c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,rad);c.fill()
  }
  function line(x,y,a,b,colour,size=2){
    c.strokeStyle=colour;c.lineWidth=size;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
  }
  function dot(x,y,r,fill,stroke,strokeWidth=2){
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill();
    if(stroke){c.strokeStyle=stroke;c.lineWidth=strokeWidth;c.stroke()}
  }
  function label(text,x,y,font,fill){
    c.fillStyle=fill;c.font='bold '+font+'px "Segoe UI",sans-serif';c.textAlign='center';c.fillText(text,x,y)
  }
  function tunnel(x,r){
    c.save();c.translate(x,270);
    dot(0,0,r+10,'#36515a');
    for(let i=0;i<60;i++){
      c.rotate(tau/60);line(0,-r,0,-r-10,'#122834',2)
    }
    dot(0,0,r,'#0a202b','#d5e0d8',3);
    c.setLineDash([6,6]);line(-r,0,r,0,'#35505b');line(0,-r,0,r,'#35505b');c.restore()
  }
  c.setTransform(canvas.width/960,0,0,canvas.height/540,0,0);
  box(0,0,960,540,'#071721');
  for(let x=0;x<960;x+=25)line(x,0,x,540,'#132d39',1);
  for(let y=0;y<540;y+=25)line(0,y,960,y,'#132d39',1);
  // At larger test diameters, separate the outlines without changing scale.
  const left=270,right=left+Math.max(profile.spacing*100,r+pr+24);
  tunnel(left,r);tunnel(right,pr);
  c.save();c.translate(left,270);
  if(train){
    c.save();c.scale(w/280,h/320);
    const metal=c.createLinearGradient(0,-148,0,130);
    metal.addColorStop(0,'#fff1d9');metal.addColorStop(1,'#88aaaa');
    box(-105,116,210,29,'#506c76',8);
    for(const x of [-98,74])box(x,127,24,33,'#6c9099',5);
    box(-92,-160,184,25,'#80a7ab',8);box(-140,-148,280,276,metal,53);
    box(-128,-136,256,166,'#082635',46);box(-110,-77,220,87,'#31586a',14);
    line(-70,2,0,-70,'#567884',16);line(0,-77,0,10,'#092532',7);
    label('GUMPI',0,-91,29,'#ffcd73');
    box(-140,45,280,30,'#0c686d');box(-140,73,280,7,'#ffb642');
    box(-120,53,52,10,'#fff4ce');box(68,53,52,10,'#fff4ce');
    box(-32,99,64,34,'#28424d',6);c.restore()
  }else{
    const base=h/2-carrier*100;
    box(-w/2,-h/2,w,h-carrier*100,'#a35e2b',3);
    for(const x of [-w/2+8,4])box(x,-h/2+9,w/2-12,h-carrier*100-18,'#d4904d',4);
    for(let k=1;k<6;k++)box(-109,-h/2+k*fit.body*100/6,218,8,'#94512d');
    for(const x of [-89,-30,30,89]){
      box(x-2,-h/2+8,5,fit.body*100-16,'#ffe1a7');box(x-10,base-66,21,5,'#ffe1a7')
    }
    if(carrier>0){
      box(-w/2,base,w,carrier*60,'#a1bfc4');
      box(-109,base+carrier*60,218,carrier*10,'#476572');
      for(const x of [-82,54])box(x,base+carrier*70,28,carrier*30,'#88a9b5')
    }
  }
  c.setLineDash([9,6]);line(-w/2,-h/2,w/2,h/2,col,3.5);c.strokeRect(-w/2,-h/2,w,h);
  c.setLineDash([]);
  for(const a of [-1,1])for(const b of [-1,1])dot(a*w/2,b*h/2,6.5,col,'#041b22');
  c.restore();

  c.save();c.translate(right,270);
  c.beginPath();c.arc(0,0,pr-1,0,tau);c.clip();
  box(-pr,-pr,2*pr,pr+top,'#1e3d49');box(-pr,y,2*pr,pr-y,'#1e3d49');
  box(-pr,top-10,2*pr,10,'#ac8159');box(-deck/2,y,deck,14,'#ac8159');
  box(-deck/2,y,deck,5,'#ffcd75');
  for(const i of [-1,0,1]){
    dot(i*43,top-34,i?11:16,'#0d2633','#80a3ab',4);
    if(i)box(i*cw*.56-25,top,50,5,'#fffae5')
  }
  function person(x,s,colour){
    c.save();c.translate(x,y);c.scale(s,s);
    dot(0,-161,13,colour);box(-6,-151,12,14,colour);box(-17,-142,34,68,colour,10);
    c.lineCap='round';
    for(const i of [-1,1]){
      line(i*15,-132,i*24,-91,colour,9);line(i*24,-91,i*22,-81,colour,9);
      line(i*9,-83,i*12,-6.5,colour,13);line(i*12,-6.5,i*18,-6.5,colour,13);
    }
    c.restore()
  }
  person(-82,1,'#cfdbd7');person(-21,.94,'#7fc3c4');
  const mint='#94efd6';
  line(65,top,65,y,mint,3);
  for(const j of [-1,1])for(const i of [-1,1]){
    const end=i===1?y:top;line(65,end,65+j*7,end-i*15,mint,3)
  }
  box(12,(y+top)/2-25,106,50,'#0a202b');label(profile.ceiling.toFixed(2)+' m',65,(y+top)/2+11,31,mint);
  c.restore()
}

function mount(trigger){
  const dialog=document.createElement('dialog');
  dialog.id='tunnel-fit';dialog.setAttribute('aria-labelledby','tf-title');
  dialog.innerHTML=`
    <div class="tf-bar"><h2 id="tf-title">A single track with a platform at each stop</h2><button type="button" aria-label="Close tunnel comparison" autofocus>×</button></div>
    <div class="tf-body">
      <div class="tf-controls">
        <label>Clear diameter <output for="tf-bore"></output><input id="tf-bore" type="range" min="3" max="5" step="0.01" value="${profile.diameter}" aria-label="Track tunnel inside diameter in metres"></label>
        <label>Vehicle<select id="tf-vehicle">
          <option value="shuttle" selected>Passenger shuttle</option>
          <option value="standard">Standard container</option>
          <option value="high">High cube container</option>
        </select></label>
        <label id="tf-skate">Carrier height <output for="tf-height"></output><input id="tf-height" type="range" min="0" max="800" step="10" value="${profile.carrier*1000}" aria-label="Carrier height in millimetres"></label>
      </div>
      <div class="tf-panel">
        <canvas role="img" width="1920" height="1080"></canvas>
        <div class="tf-captions">
          <p><strong id="tf-name"></strong><span id="tf-dims"></span></p>
          <p><strong>Platform · ${profile.diameter.toFixed(2)} m bore</strong><span id="tf-deck"></span></p>
        </div>
      </div>
      <p class="tf-result" role="status"></p>
      <p class="tf-explain"></p>
      <p class="tf-note">The 3D model uses ${profile.diameter.toFixed(2)} m as a working example. The slider changes the left tunnel in this drawing. The platform tunnel stays fixed. Allow for track, movement, bends and emergency access when sizing the real tunnel. <a href="https://tools.tritoncontainer.com/tritoncontainer/unitSpecs/fleet" target="_blank" rel="noopener noreferrer">Triton container sizes ↗</a></p>
    </div>`;
  (trigger.closest('main')||document.body).append(dialog);
  trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-controls',dialog.id);
  const get=q=>dialog.querySelector(q);
  const bore=get('#tf-bore'),shuttle=get('#tf-vehicle'),height=get('#tf-height'),canvas=get('canvas');
  function update(){
    const diameter=bore.valueAsNumber,train=shuttle.value==='shuttle';
    const fit=tunnelFit(shuttle.value,diameter,height.valueAsNumber/1000);
    const {name,width,body,height:total,delta,diagonal}=fit;
    const mm=Math.round(Math.abs(delta)*500),fitText=delta<0?'overlap at each corner':'gap at each corner';
    const diameterLabel=diameter.toFixed(2)+' m';
    bore.setAttribute('aria-valuetext',diameterLabel);
    get('output[for=tf-bore]').textContent=diameterLabel;
    height.disabled=train;
    get('output[for=tf-height]').textContent=train?'Included':height.value+' mm';
    height.setAttribute('aria-valuetext',height.value+' mm');
    get('#tf-skate').classList.toggle('tf-disabled',train);
    diagram(canvas,fit,train);
    canvas.setAttribute('aria-label',`Track tunnel ${diameter.toFixed(3)} m across. The ${name.toLowerCase()} is on the left. The platform ceiling on the right is ${profile.ceiling.toFixed(2)} m high.`);
    get('#tf-name').textContent=name;
    get('#tf-dims').textContent=width.toFixed(3)+' × '+total.toFixed(3)+' m';
    get('#tf-deck').textContent=profile.platformWidth.toFixed(2)+' m wide';
    get('.tf-result').classList.toggle('tf-short',delta<0);
    get('.tf-result').innerHTML=`<strong>${mm?mm+' mm '+fitText:'Corners touch within 1 mm'}</strong> <span>${diagonal.toFixed(3)} m minimum diameter</span>`;
    get('.tf-explain').textContent=(train?
      'The proposed shuttle dimensions include its wheels. ':
      'A '+body.toFixed(3)+' m container '+(fit.carrier?'on this full-width carrier stands '+total.toFixed(3)+' m tall. ':'is shown without a carrier. '))+
      'For a perfectly centred rectangle, the dashed diagonal gives the smallest inside diameter before any extra clearance.';
  }
  shuttle.onchange=height.oninput=bore.oninput=update;
  trigger.onclick=()=>{update();dialog.showModal()};
  get('.tf-bar button').onclick=()=>dialog.close();
  dialog.addEventListener('keydown',event=>event.stopPropagation());
  dialog.addEventListener('click',event=>{
    const r=dialog.getBoundingClientRect();
    if(event.target===dialog&&(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom))dialog.close();
  });
}

if(typeof document!=='undefined'){
  const button=document.getElementById('fit');
  if(button)mount(button);
}
