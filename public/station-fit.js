import {junner} from './junner-path.js';
import {highCube,sweptFit,trialDiameter} from './station-sweep.js';
import {profile} from './station-profile.js';

// Dimensions in metres, measured inside the lining. Before running margins,
// a centred rectangle fits exactly when its diagonal equals the clear diameter.
const sizes={
  shuttle:[profile.trainWidth,profile.trainHeight,'Passenger shuttle'],
  standard:[2.438,2.591,'Standard container'],
  high:[highCube.width,highCube.body,'High cube']
};
export function tunnelFit(vehicle='shuttle',diameter=profile.diameter,skate=profile.carrier){
  const [width,body,name]=sizes[vehicle];
  const carrier=vehicle==='shuttle'?0:skate;
  const height=body+carrier,diagonal=Math.hypot(width,height);
  return {width,body,name,carrier,height,diagonal,radius:diameter/2,delta:diameter-diagonal};
}

// Both passenger sections share one scale. Freight has separate end and plan views.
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
  const left=train?270:244,right=left+Math.max((fit.spacing??profile.spacing)*100,r+pr+24);
  c.save();
  if(!train){
    const scale=Math.min(1,222/r);
    c.translate(left,270);c.scale(scale,scale);c.translate(-left,-270)
  }
  tunnel(left,r);if(train)tunnel(right,pr);
  c.save();c.translate(left,270+(fit.railDrop*100-h/2));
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
  if(!train){
    const {inner,outer,length,pivots,bend}=fit;
    const colour=fit.gap<0?'#ff926b':'#93f5d7';
    const inside=-w/2-inner*100,outside=w/2+outer*100;
    // Outline the combined swept width. The two extremes occur at
    // different sections of the container, so the body stays unscaled.
    c.setLineDash([7,5]);c.lineWidth=3;c.strokeStyle=colour;
    c.strokeRect(inside,-h/2,outside-inside,h);c.setLineDash([]);
    for(const x of [inside,outside])for(const a of [-1,1])
      dot(x,a*h/2,6.2,colour,'#041b22');
    c.restore();c.restore();
    line(482,40,482,500,'#284650',2);
    // Overhead view in metres, with steering centres on the circular guideway.
    const k=28,mid=719,cy=270,hh=w*k/200,ll=length*k/2,pp=pivots*k/2;
    const arcY=(x,offset)=>cy+k*(Math.sqrt((bend+offset)**2-(x/k)**2)-bend+inner);
    function arc(offset,ink,thickness){
      c.beginPath();c.strokeStyle=ink;c.lineWidth=thickness;
      for(let x=-214;x<=214;x+=2)c.lineTo(mid+x,arcY(x,offset));
      c.stroke()
    }
    const yellow='#ffd28a',blue='#8fdef7',muted='#b3ced6';
    arc(0,'#294453',hh*2+22);
    for(const d of [-.65,.65])arc(d,'#7095a2',4);
    box(mid-ll,cy-hh,ll*2,hh*2,'#d48d48',4);
    for(let x=-ll+6;x<ll-4;x+=8)line(mid+x,cy-hh+4,mid+x,cy+hh-4,'#9e592d',3);
    c.setLineDash([9,6]);arc(0,'#112e38',3);c.setLineDash([]);
    for(const x of [-pp,pp])dot(mid+x,cy,9,'#113844','#cbfbff',4);
    line(mid,cy-hh,mid,166,blue);dot(mid,cy-hh,6,blue,'#102631');
    for(const x of [-ll,ll]){
      line(mid+x,cy+hh,mid+x,368,yellow);
      dot(mid+x,cy+hh,6,yellow,'#102631')
    }
    label('Middle swings in',mid,101,27,muted);
    label((inner*1000).toFixed(1)+' mm',mid,146,36,blue);
    label('Ends swing out',mid,400,27,muted);
    label((outer*1000).toFixed(1)+' mm',mid,445,36,yellow);
    return
  }
  c.setLineDash([9,6]);line(-w/2,-h/2,w/2,h/2,col,3.5);c.strokeRect(-w/2,-h/2,w,h);
  c.setLineDash([]);
  for(const a of [-1,1])for(const b of [-1,1])dot(a*w/2,b*h/2,6.5,col,'#041b22');
  c.restore();c.restore();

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
    <div class="tf-bar"><h2 id="tf-title">Tunnel fit</h2><button type="button" aria-label="Close tunnel comparison" autofocus>×</button></div>
    <div class="tf-body">
      <div class="tf-controls">
        <label>Vehicle<select id="tf-vehicle">
          <option value="high">40 ft high cube</option>
          <option value="standard">40 ft standard</option>
          <option value="shuttle">Passenger shuttle</option>
        </select></label>
        <label>Clear diameter <output for="tf-bore"></output><input id="tf-bore" type="range" min="3" max="5.5" step="0.01" value="4.3" aria-label="Track tunnel inside diameter in metres"></label>
        <label id="tf-skate">Carrier height <output for="tf-height"></output><input id="tf-height" type="range" min="0" max="800" step="10" value="${profile.carrier*1000}" aria-label="Carrier height in millimetres"></label>
      </div>
      <div class="tf-controls tf-curve">
        <label>Rail position<select id="tf-rail"><option value="centre">Centre the load</option><option value="station">As in station</option></select></label>
        <label>Turn radius <output for="tf-turn"></output><input id="tf-turn" type="range" min="30" max="300" step="5" value="150" aria-label="Track centreline radius in metres"></label>
        <label>Pivot spacing <output for="tf-span"></output><input id="tf-span" type="range" min="6" max="11" step=".1" value="8.6" aria-label="Distance between steering pivots in metres"></label>
      </div>
      <div class="tf-panel">
        <canvas role="img" width="1920" height="1080"></canvas>
        <div class="tf-captions">
          <p><strong id="tf-name"></strong><span id="tf-dims"></span></p>
          <p><strong id="tf-side"></strong><span id="tf-deck"></span></p>
        </div>
      </div>
      <p class="tf-result" role="status"></p>
      <div class="tf-actions"><button id="tf-current">Test station bore</button><button id="tf-size">Size for 100 mm gap</button></div>
      <p class="tf-explain"></p>
      <p class="tf-note"></p>
    </div>`;
  (trigger.closest('main')||document.body).append(dialog);
  trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-controls',dialog.id);
  const get=q=>dialog.querySelector(q);
  const bore=get('#tf-bore'),vehicle=get('#tf-vehicle'),height=get('#tf-height'),canvas=get('canvas');
  const turn=get('#tf-turn'),span=get('#tf-span'),rail=get('#tf-rail');
  // The shuttle floor is above the rail by the same amount as the carrier.
  const atJunner=()=>new URLSearchParams(location.search).get('site')==='junner';
  const diameter=()=>atJunner()?junner.diameter:profile.diameter;
  function stationSettings(){
    bore.value=diameter();rail.value='station';
    if(atJunner()){
      vehicle.value='high';turn.value=junner.radius;
      span.value=junner.pivots;height.value=profile.carrier*1000;
    }
  }
  const fmt=v=>v.toFixed(3)+' m';
  const describe=gap=>Math.abs(gap)<.0005?'under 1 mm from contact':
    Math.round(Math.abs(gap)*1000)+' mm '+(gap<0?'overlap':'gap');
  function show(input,value){
    get('output[for='+input.id+']').textContent=value;input.setAttribute('aria-valuetext',value)
  }
  function load(){return tunnelFit(vehicle.value,bore.valueAsNumber,height.valueAsNumber/1000)}
  function update(){
    const base=load(),train=vehicle.value==='shuttle';
    const stationDrop=atJunner()?junner.railDrop:profile.trainHeight/2;
    if(train){
      base.railDrop=stationDrop;
      base.spacing=atJunner()?junner.spacing:profile.spacing;
      base.diagonal=2*Math.hypot(base.width/2,Math.max(stationDrop,base.height-stationDrop));
      base.delta=base.radius*2-base.diagonal
    }
    const fit=train?base:sweptFit(base,turn.valueAsNumber,span.valueAsNumber,rail.value==='station'?stationDrop:base.height/2);
    const {width,height:total}=fit;
    get('#tf-title').textContent=train?'Shuttle and platform':'Container clearance on a bend';
    for(const el of ['#tf-skate','.tf-curve','.tf-actions'])get(el).hidden=train;
    dialog.classList.toggle('tf-passenger',train);
    bore.max=train?'5':'5.5';
    show(bore,bore.valueAsNumber.toFixed(2)+' m');show(height,height.value+' mm');
    show(turn,turn.value+' m');show(span,span.valueAsNumber.toFixed(1)+' m');
    diagram(canvas,fit,train);
    get('#tf-name').textContent=train?fit.name:'Swept width · '+fmt(width+fit.inner+fit.outer);
    get('#tf-dims').textContent=train?fmt(width)+' × '+fmt(total):'Rail '+fmt(fit.railDrop)+' below centre';
    get('#tf-side').textContent=train?'Platform · '+profile.diameter.toFixed(2)+' m bore':'Plan · '+turn.value+' m turn';
    get('#tf-deck').textContent=train?profile.platformWidth.toFixed(2)+' m wide':'Pivots '+span.valueAsNumber.toFixed(1)+' m apart';
    const gap=train?fit.delta/2:fit.gap;
    get('.tf-result').classList.toggle('tf-short',gap<0);
    get('.tf-result').innerHTML='<strong>'+describe(gap)+(train?' at tightest corner':' on the bend')+'</strong><span>'+
      (train?'':describe(fit.straightGap)+' straight · ')+fmt(Math.ceil((train?fit.diagonal:fit.required)*1000)/1000)+' minimum bore</span>';
    canvas.setAttribute('aria-label',train?'Shuttle beside the platform with a 2.4 m ceiling.':
      'Swept envelope. Centre moves in '+(fit.inner*1000).toFixed(1)+' mm. Ends move out '+(fit.outer*1000).toFixed(1)+' mm.');
    get('.tf-explain').textContent=train?'This straight section includes the wheels and uses the station rail height.':
      'The dashed outline covers a '+fmt(fit.length)+' × '+fmt(width)+' box and carrier, '+fmt(total)+' tall. '+
      (rail.value==='station'?'Rail height matches the station.':'The test shifts the rails to centre the loaded carrier.')+
      (atJunner()?' The Junner model uses a '+diameter().toFixed(2)+' m bore and '+junner.radius+' m bends. Slider changes only test alternatives.':' The 3D station keeps its 4 m bore.');
    get('#tf-current').textContent=atJunner()?'Reset to Junner route':'Test station bore';
    get('.tf-note').innerHTML=train?'The platform tunnel stays fixed. Allow for track, movement and emergency access.':
      'Static geometry on a level circular curve. The 100 mm radial gap is a trial allowance. Motion, track tolerances, transitions and platform edges still need checks. <a href="https://unece.org/sites/default/files/2025-12/ECE-TRANS-WP.24-CTU-2025-Inf01e_.pdf#page=73" target="_blank" rel="noopener noreferrer">Container sizes ↗</a>';
  }
  get('#tf-current').onclick=()=>{stationSettings();update()};
  get('#tf-size').onclick=()=>{rail.value='centre';bore.value=trialDiameter(load(),turn.valueAsNumber,span.valueAsNumber);update()};
  vehicle.onchange=()=>{bore.max=vehicle.value==='shuttle'?'5':'5.5';bore.value=vehicle.value==='shuttle'||atJunner()?diameter():4.3;rail.value=atJunner()?'station':'centre';update()};
  rail.onchange=turn.oninput=span.oninput=height.oninput=bore.oninput=update;
  let previous;
  trigger.onclick=()=>{
    if(atJunner())stationSettings();
    else if(previous){bore.value=vehicle.value==='shuttle'?profile.diameter:4.3;rail.value='centre'}
    previous=atJunner();update();dialog.showModal()
  };
  if(new URLSearchParams(location.search).get('fit')==='high')trigger.click();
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
