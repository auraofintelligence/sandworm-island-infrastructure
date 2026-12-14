import {sizes,podBend} from './pod-service.js?v=pods';
import {profile} from './station-profile.js';

// Both tunnels share one scale. Plot the envelope of a pod on a trial bend.
function diagram(canvas,fit){
  const c=canvas.getContext('2d'),{width,height,radius,gap}=fit;
  const w=width*100,h=height*100,r=radius*100,pr=profile.diameter*50;
  const deck=profile.platformWidth*100,y=profile.floorDrop*100,top=y-profile.ceiling*100;
  const cw=Math.sqrt(pr*pr-top*top),col=gap>=0?'#9df7d9':'#ff9b75',tau=Math.PI*2;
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
  const left=264,right=left+Math.max(profile.spacing*100,r+pr+24);
  tunnel(left,r);tunnel(right,pr);
  c.save();c.translate(left,270);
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
  box(-32,99,64,34,'#28424d',6);c.restore();
  // The two extremes occur at different points along the pod.
  const inside=-w/2-fit.inner*100,outside=w/2+fit.outer*100;
  c.setLineDash([8,5]);c.strokeStyle=col;c.lineWidth=3;
  c.strokeRect(inside,-h/2,outside-inside,h);c.setLineDash([]);
  for(const a of [inside,outside])for(const b of [-1,1])dot(a,b*h/2,6.5,col,'#041b22');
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
  const choices=Object.keys(sizes).map(Number).sort((a,b)=>a-b).map(n=>
    '<option value="'+n+'">'+n+' m · '+sizes[n].seats+' seats</option>').join('');
  dialog.innerHTML=`
    <div class="tf-bar"><h2 id="tf-title">Pod and platform</h2><button type="button" aria-label="Close tunnel comparison" autofocus>×</button></div>
    <div class="tf-body">
      <div class="tf-controls">
        <label>Pod length<select id="tf-length">${choices}</select></label>
        <label>Tunnel diameter <output for="tf-bore"></output><input id="tf-bore" type="range" min="3" max="5" step="0.01" aria-label="Inside diameter of the pod tunnel in metres"></label>
        <label>Trial bend radius <output for="tf-turn"></output><input id="tf-turn" type="range" min="30" max="300" step="5" value="100" aria-label="Example bend radius in metres"></label>
      </div>
      <div class="tf-panel">
        <canvas role="img" width="1920" height="1080"></canvas>
        <div class="tf-captions">
          <p><strong id="tf-name"></strong><span id="tf-dims"></span></p>
          <p><strong id="tf-side"></strong><span id="tf-deck"></span></p>
        </div>
      </div>
      <p class="tf-result" role="status"></p>
      <div class="tf-actions"><button id="tf-current">Reset to station size</button><button id="tf-size">See pods in 3D</button></div>
      <p class="tf-explain"></p>
      <p class="tf-note">The dashed line shows the space the pod needs on the example bend. This compares shapes only. Movement, track tolerances and emergency access need separate checks.</p>
    </div>`;
  (trigger.closest('main')||document.body).append(dialog);
  trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-controls',dialog.id);
  const get=q=>dialog.querySelector(q);
  const bore=get('#tf-bore'),length=get('#tf-length'),turn=get('#tf-turn'),canvas=get('canvas');
  const show=input=>{
    const value=input.valueAsNumber.toFixed(input===bore?2:0)+' m';
    get('output[for='+input.id+']').textContent=value;input.setAttribute('aria-valuetext',value)
  };
  const describe=gap=>Math.abs(gap)<.0005?'Under 1 mm from contact':
    Math.round(Math.abs(gap)*1000)+' mm '+(gap<0?'overlap':'gap');
  function update(){
    const fit=podBend(Number(length.value),turn.valueAsNumber,bore.valueAsNumber);
    show(bore);show(turn);
    diagram(canvas,fit);
    get('#tf-name').textContent=fit.length+' m pod';
    get('#tf-dims').textContent=fit.width+' m wide × '+fit.height+' m tall';
    get('#tf-side').textContent='Platform · '+profile.diameter+' m tunnel';
    get('#tf-deck').textContent=profile.platformWidth+' m wide';
    const result=get('.tf-result');
    result.classList.toggle('tf-short',fit.gap<0);
    result.innerHTML='<strong>'+describe(fit.gap)+' on the bend</strong><span>'+describe(fit.straightGap)+' on a straight</span>';
    canvas.setAttribute('aria-label',fit.length+' m pod in a '+bore.value+' m tunnel beside a platform with a '+profile.ceiling+' m ceiling.');
    get('.tf-explain').textContent='On this bend the middle swings in '+(fit.inner*1000).toFixed(1)+' mm and the ends swing out '+(fit.outer*1000).toFixed(1)+' mm. The 3D station keeps its '+profile.diameter+' m tunnels.';
    get('#tf-size').textContent='See '+fit.length+' m pods in 3D'
  }
  length.onchange=turn.oninput=bore.oninput=update;
  get('#tf-current').onclick=()=>{bore.value=profile.diameter;update()};
  get('#tf-size').onclick=()=>{
    dialog.close();
    trigger.dispatchEvent(new CustomEvent('previewpods',{detail:Number(length.value)}))
  };
  trigger.onclick=()=>{
    const selected=new URLSearchParams(location.search).get('length');
    length.value=Object.hasOwn(sizes,selected)?selected:'6';
    bore.value=profile.diameter;
    get('#tf-size').hidden=document.querySelector('#render').hidden;
    update();dialog.showModal()
  };
  const params=new URLSearchParams(location.search);
  // Wait for the station viewer to install its preview handler or show its
  // WebGL fallback before offering the 3D button on a direct link.
  if(params.get('fit')==='pods'&&params.get('view')!=='route'){
    document.addEventListener('DOMContentLoaded',()=>trigger.click(),{once:true})
  }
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
