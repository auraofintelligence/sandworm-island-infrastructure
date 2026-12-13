/* Draw OpenStreetMap data in a local equirectangular projection. */
(()=>{
 const ui=document.getElementById('approach-map'), geo=window.GumpiGeography;
 if(!ui||!geo)return;
 const {town,island,trace}=geo, canvas=ui.querySelector('canvas'),ctx=canvas.getContext('2d');
 if(!ctx)return;
 const aqua='#75f7e3',gold='#ffd27c',white='#fffef7',dark='#0a1a22';
 const entry={'#sites':'sites','#loop-map':'loop','#parked':'parked','#landings':'both'};
 const photo=new Image();let mode=entry[location.hash]||'parked',aerial=true;
 // Luke Hayes' hand-drawn marks on three reference views. Calibrated to visible road junctions,
 // kept apart from the mapped road centrelines and excluded from length calculations.
 const marks=[[[803,529],[879,527],[945,529]],[[970,536],[997,572],[1008,592],[1012,539],[1004,488],[1015,380]],[[969,479],[1010,373],[1062,281],[1106,214],[1133,193],[1153,128]],[[1055,415],[1071,421],[1070,503],[1060,514]],[[998,626],[996,673],[968,698],[941,720],[879,795]],[[673,781],[766,792],[838,800]],[[1019,698],[1043,801]]].map(line=>line.map(([x,y])=>[153.4049737+(x-987)*.00000852,-27.4935333-(y-540)*.00000757]));
 const circuit=[[833,353],[874,318],[910,268],[953,230],[991,218],[1034,225],[1068,254],[1077,303],[1073,386],[1058,476],[1030,610],[1005,657],[976,703],[934,738],[860,776],[826,772],[785,755],[750,702],[735,636],[728,546],[754,468],[796,394],[833,353]].map(([x,y])=>[153.4069484+(x-987)*.00002418,-27.4977824-(y-540)*.00002147]);
 // Luke's two Google Maps measurements, 13 December 2026. Match the pixel outlines
 // to the displayed areas and viewport centres. These are study areas, not lot lines.
 function studyArea(lon,lat,area,vertices){
   const twicePixels=vertices.reduce((s,[x,y],i)=>{
     const [u,v]=vertices[(i+1)%vertices.length];
     return s+x*v-y*u;
   },0);
   const degrees=Math.sqrt(2*area/Math.abs(twicePixels))/111195;
   return vertices.map(([x,y])=>[lon+(x-987)*degrees/Math.cos(lat*Math.PI/180),lat-(y-540)*degrees]);
 }
 const south=studyArea(153.4075433,-27.4999371,12025.17,[[586,662],[847,658],[848,824],[590,827]]);
 const north=studyArea(153.4074575,-27.4995421,45849.88,[[1026,700],[1465,721],[1472,499],[1347,344],[1295,396],[1235,359],[1253,283],[1049,267],[1032,309]]);
 const length=path=>path.slice(1).reduce((sum,[x,y],i)=>{
   const [a,b]=path[i],rad=Math.PI/180;
   return sum+6371008.8*rad*Math.hypot((x-a)*Math.cos((y+b)*rad/2),y-b);
 },0);
 const one=length(trace.oneMile),two=length(trace.junner);
 for(const n of ui.querySelectorAll('[data-metres]')){
   n.textContent=({one:Math.round(one/10)*10+' m',two:(two/1000).toFixed(2)+' km',difference:Math.round((two-one)/10)*10+' m'})[n.dataset.metres];
 }
 function draw(){
  const w=canvas.clientWidth,h=canvas.clientHeight,scale=Math.min(window.devicePixelRatio||1,2.5);
  if(!w||!h)return;
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);ctx.scale(scale,scale);
  const close=mode==='parked', loop=mode==='loop',sites=mode==='sites',wide=mode==='island',data=wide?island:town;
  const cx=wide?153.472:close?153.4046:loop?153.4059:sites?153.4057:153.4036, cy=wide?-27.452:close?-27.49316:loop?-27.49765:sites?-27.5009:-27.49835;
  const cos=Math.cos(cy*Math.PI/180);
  const k=wide?Math.min(w/(.171*cos),h/.137):close?Math.min(w/(.0082*cos),h/.0083):sites?Math.min(w/(.0114*cos),h/.0083):Math.min(w/(.0124*cos),h/.0163);
  const project=([x,y])=>[w/2+(x-cx)*cos*k,h/2+(cy-y)*k];
  const satellite=aerial&&!wide&&photo.naturalWidth>0;
  const path=pts=>{ctx.beginPath();pts.forEach((xy,i)=>{let [x,y]=project(xy);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)})};
  const line=(pts,color,width)=>{path(pts);ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()};
  const dot=(pos,color,r=5)=>{let [x,y]=project(pos);ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.lineWidth=2.5;ctx.strokeStyle=dark;ctx.fillStyle=color;ctx.fill();ctx.stroke()};
  const label=(p,text,dx,dy,align='left',color=white,bold=false)=>{
   let [x,y]=project(p);ctx.font=(bold?'750 ':'600 ')+(bold?(w<390?13:16):(w<390?11:13))+'px system-ui';
   let len=ctx.measureText(text).width;x+=dx;if(align==='right')x-=len;if(align==='center')x-=len/2;
   x=Math.min(w-len-10,Math.max(10,x));y+=dy;
   ctx.fillStyle=bold?'#091b23f2':'#091b23c9';
   ctx.beginPath();ctx.roundRect(x-5,y-(bold?13:10),len+10,bold?26:20,5);ctx.fill();
   ctx.fillStyle=color;ctx.textBaseline='middle';ctx.fillText(text,x,y);
  };
  ctx.fillStyle='#103b4c';ctx.fillRect(0,0,w,h);
  if(satellite){
    const [x,y]=project([153.38,-27.48]);ctx.drawImage(photo,x,y,.04*k*cos,.04*k);ctx.fillStyle='#00192355';ctx.fillRect(0,0,w,h)
  }else{
    for(const [group,color] of [['land','#36504b'],['green','#355d4a'],['beach','#9f936a'],['piers','#dfceb1']]){
     for(const pts of data[group]||[]){path(pts);ctx.closePath();ctx.fillStyle=color;ctx.fill()}
    }
  }
  for(const [name,kind,pts] of data.roads){
    const main=['secondary','tertiary'].includes(kind)||name==='Yabby Street';
    if(!main&&((satellite&&!sites&&!close)||wide))continue;
    if(['pedestrian','path','track','footway','cycleway'].includes(kind))continue;
    line(pts,main?(satellite?'#f8f2deac':'#b1c4b8'):'#b5cbbb62',main?2:1);
  }
  if(sites||loop){
    for(const [ring,colour] of [[south,gold],[north,aqua]]){
      path(ring);ctx.closePath();ctx.fillStyle=colour+'44';ctx.fill();
      ctx.lineJoin='round';ctx.strokeStyle=dark;ctx.lineWidth=sites?5:4;ctx.stroke();
      ctx.strokeStyle=colour;ctx.lineWidth=sites?2.6:2;ctx.stroke();
    }
  }
  if(wide){
    for(const [name,kind,pts] of data.roads){
      const branch=['Beehive Road','Claytons Road','Ballow Street'].includes(name);
      if(!branch&&!['East Coast Road','Bingle Road','Ballow Road','Junner Street','Dickson Way','Mooloomba Road'].includes(name))continue;
      line(pts,branch?gold:aqua,2.8)
    }
    for(const [name,xy] of [['Amity Point',[153.44113,-27.40139]],['Point Lookout',[153.53324,-27.43131]],['Dunwich / Gumpi',trace.from]]){
       dot(xy,white);label(xy,name,0,-22,'center',white,true)
    }
    label([153.458,-27.417],'Beehive Rd',-12,4,'right',gold);
    label([153.506,-27.429],'Dickson Way',4,27,'center',aqua);
    label([153.433,-27.466],'East Coast Rd',10,12);
  }else if(close){
    for(const points of marks){line(points,'#291323ae',9);line(points,'#ff8b73',5)}
    const flyer=town.ferries[1][1];
    dot(flyer,aqua,7);label(flyer,'One Mile',-3,-25,'center',aqua,true);
    label([153.40394,-27.49338],'Yabby St',-6,21,'center');
    label([153.40574,-27.49202],'Dickson Way',9,-12);
    label([153.4048,-27.49508],'Bingle Rd',-19,-6,'right');
    label([153.40322,-27.49587],'Flinders Ave',0,16,'center');
    label([153.40548,-27.49547],'Mitchell Cres',14,1);
    if(w>430)label([153.40405,-27.49311],'Little Ship Club',-3,-21,'center');
  }else if(loop){
    line(circuit,'#0e1924cc',7);ctx.setLineDash([10,6]);line(circuit,'#fbf8d1',4);ctx.setLineDash([]);
    const a=town.ferries[1][1],b=town.ferries[0][1];
    for(const [name,p] of [['One Mile',a],['Junner Street',b]]){
      dot(p,white,7);
      if(w<455&&p===a)label(p,name,0,-21,'center',white,true);
      else if(w<455)label(p,name,15,2,'left',white,true);
      else label(p,name,-13,-8,'right',white,true);
    }
    label(south[2],'A · South',6,17,'left',gold);
    label(north[6],'B · North',6,-16,'left',aqua);
    label([153.4041,-27.4974],'Dunwich',1,0,'center');
  }else if(sites){
    for(const [name,kind,pts] of data.roads)if(['Mallon Street','Junner Street','Mitchell Crescent','Ballow Road','Mermaid Street','Barton Street'].includes(name)){
      line(pts,'#071b2399',5);line(pts,white,2);
    }
    const pier=town.ferries[0][1];
    dot(pier,white,6);label(pier,'Junner Street',0,24,'left',white,true);
    label([153.4053,-27.50045],'Mallon St',-3,-15,'right');
    label([153.40686,-27.4985],'Mermaid St',-8,1,'right');
    if(w>460)label([153.4101,-27.50068],'Mitchell Cres',-3,17,'right');
    label(north[7],'B · North',6,-42,'center',aqua,true);
    label(north[7],'45,849.88 m²',6,-18,'center',aqua);
    label(south[2],'A · South',-9,22,'center',gold,true);
    label(south[2],'12,025.17 m²',-9,46,'center',gold);
    label([153.40392,-27.50076],'Ballow Rd',-16,7,'right');
  }else{
    for(const [key,c] of [['junner',gold],['oneMile',aqua]]){
      ctx.globalAlpha=mode==='both'||mode===key?1:.38;
      line(trace[key],dark,8);line(trace[key],c,4.5);dot(trace[key].at(-1),c,5.5);ctx.globalAlpha=1;
    }
    dot(trace.from,white,6);
    const A=town.ferries[1][1],B=town.ferries[0][1];
    dot(A,aqua,6);dot(B,gold,6);
    label(A,'One Mile',-14,-8,'right',aqua,true);label(B,'Junner Street',12,21,'left',gold,true);
    label(trace.from,'Yabby St',-15,13,'right',aqua);
    label(trace.from,'East Coast Rd',10,-28);
    label([153.40404,-27.49633],w<430?'School':'Dunwich State School',14,-1);
    label([153.4036,-27.4971],'Bingle Rd',-14,9,'right',gold);
    label([153.40274,-27.49934],'Cunningham St',-13,-7,'right');
    label([153.4033,-27.5],'Ballow Rd',15,-8,'left',gold);
    label([153.4024,-27.50066],'Ron Stark Oval',-11,4,'right');
    label([153.40404,-27.50142],'Hall',9,6);
    if(w>405)label([153.40155,-27.50307],'Barge queue',17,-4);
  }
  const metres=wide?1000:close?50:100;
  ctx.fillStyle=dark;ctx.fillRect(10,h-37,Math.max(wide?106:98,46+k*metres/111195),28);
  ctx.font='bold 12px system-ui';ctx.textBaseline='middle';ctx.fillStyle=white;ctx.fillText('N ↑',18,h-23);
  ctx.fillRect(46,h-17,k*metres/111195,2);ctx.fillText(wide?'1 km':close?'50 m':'100 m',46,h-26);
 }
 const buttons=[...ui.querySelectorAll('[data-route]')];
 for(const anchor of document.querySelectorAll('a[data-jump]'))anchor.addEventListener('click',()=>{mode=anchor.dataset.jump;update()});
 window.addEventListener('hashchange',()=>{if(entry[location.hash]){mode=entry[location.hash];update()}});
 const toggle=ui.querySelector('[data-layer]');
 function update(){
   for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.route===mode));
   for(const panel of ui.querySelectorAll('[data-story]'))panel.hidden=panel.dataset.story!==mode;
   toggle.hidden=mode==='island'||!photo.naturalWidth;toggle.textContent=aerial?'Street map':'Satellite';
   const areas=mode==='loop'||mode==='sites'?' Luke’s measured outlines cover 12,025.17 square metres south of Mallon Street and 45,849.88 square metres to the north.':'';
   canvas.setAttribute('aria-label',ui.querySelector('[data-story="'+mode+'"] h3').textContent+'.'+areas+' Road descriptions and data sources follow.');
   draw()
 }
 for(const b of buttons)b.onclick=()=>{mode=b.dataset.route;update()};
 toggle.onclick=()=>{aerial=!aerial;update()};
 photo.onload=update;photo.onerror=()=>{aerial=false;update()};photo.src='images/dunwich-qsat.webp';
 if(window.ResizeObserver)new ResizeObserver(draw).observe(canvas);else window.addEventListener('resize',draw);
 update()
})();
