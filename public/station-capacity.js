// Working dimensions in metres. Keep the two starting layouts in step with the 3D rows.
(()=>{
 const panel=document.querySelector('#capacity');
 if(!panel)return;
 const find=s=>panel.querySelector(s), canvas=find('canvas'), ctx=canvas.getContext('2d');
 const fields=Object.fromEntries([...panel.querySelectorAll('input')].map(el=>[el.name,el]));
 const buttons=[...panel.querySelectorAll('[data-lot]')];
 const layouts={mallon:{positions:26,width:137.32,length:87.57,area:12025.17},north:{positions:42,width:'',length:'',area:45849.88}};
 const settings={};
 let site;
 const fmt=n=>n.toLocaleString('en-AU',{maximumFractionDigits:2});
 const text=(key,value)=>find('[data-'+key+']').textContent=value;
 const round=n=>Math.round(n*100)/100;
 function draw({positions,pitch,depth,aisle,endLane,crossing,station},w,h){
  if(!ctx)return;
  canvas.setAttribute('aria-label','Six pairs of parking rows, each row with '+(positions-1)+' bays and one shared access strip. The crossing connects both sides to the central station path.');
  ctx.setTransform(1,0,0,1,0,0);
  ctx.clearRect(0,0,canvas.width,canvas.height);
  const scale=Math.min(938/w,692/h);
  ctx.setTransform(scale,0,0,scale,(canvas.width-scale*w)/2,(canvas.height-scale*h)/2);
  const rect=(x,y,a,b,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,a,b)};
  const group=depth*2+aisle,half=Math.floor(positions/2),centre=w/2,crossY=endLane+half*pitch;
  rect(0,0,w,h,'#31464d');
  rect(centre-station/2,0,station,h,'#24524d');
  rect(centre-station*.11,0,station*.22,h,'#eadfc4');
  rect(0,crossY,w,crossing,'#eadfc4');
  const roofH=Math.min((h-crossY-crossing)*.7,station*.52);
  rect(centre-station*.43,h-roofH-endLane*.4,station*.86,roofH,'#0a2028');
  const size=Math.min(station*.135,roofH*.4);
  ctx.fillStyle='#fff0cd';ctx.font='bold '+size+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText('STATION',centre,h-roofH/2-endLane*.4);
  for(let i=0;i<6;i++){
   const base=i*group+(i>=3?station:0);
   for(let j=0;j<positions;j++){
    const y=endLane+j*pitch+(j>=half?crossing:0);
    if(j%2===0)rect(base+group/2-aisle*.025,y,aisle*.05,pitch*.96,'#a1b9bb');
    for(const x of [base,base+depth+aisle]){
     rect(x+.04*depth,y+.06*pitch,.92*depth,.88*pitch,j===half?'#72513c':j===half+1?'#83bcff':'#74d9cb');
     if(j===half)for(let k=0;k<4;k++)for(let n=0;n<8;n++)rect(x+depth*(.06+.215*k+.01*n),y+pitch*(.06+.11*n),depth*.11,pitch*.112,'#ffbc69');
    }
   }
  }
 }
 function update(){
  const {area}=layouts[site],v={};
  const demand=find('[data-demand]');
  demand.hidden=true;
  const invalid=Object.values(fields).find(f=>f.name!=='demand'&&(!f.validity.valid||f.valueAsNumber>10000));
  if(invalid){
   text('count','·');text('sum','Check the highlighted dimensions and complete every row setting.');
   for(const field of ['footprint','area','fit','working'])text(field,'');
   canvas.hidden=true;return;
  }
  canvas.hidden=false;
  for(const [key,input] of Object.entries(fields))v[key]=input.value===''?null:input.valueAsNumber;
  const {positions,pitch,depth,aisle,endLane,crossing,station,width,length}=v;
  const w=round(6*(depth*2+aisle)+station),h=round(positions*pitch+endLane*2+crossing);
  const required=round(w*h),count=(positions-1)*12;
  text('count',fmt(count));
  text('sum','12 rows × '+positions+' positions less 12 access strips');
  text('footprint',fmt(w)+' m × '+fmt(h)+' m');
  text('area',fmt(required)+' m² required · '+fmt(area)+' m² outlined');
  const issues=[];
  if(width!==null&&w>width)issues.push(fmt(w-width)+' m too wide');
  if(length!==null&&h>length)issues.push(fmt(h-length)+' m too long');
  if(required>area)issues.push(fmt(required-area)+' m² over the whole outline');
  const unknown=width===null||length===null;
  let fit;
  if(issues.length)fit='This layout is '+issues.join(' and ')+'.';
  else if(unknown)fit='This would take '+fmt(100*required/area)+'% of the marked area. Check for a continuous rectangle this size among the trees and existing uses.';
  else fit='Spare width '+fmt(width-w)+' m. Spare length '+fmt(length-h)+' m. Check entrances, drainage and tree clearances before counting on these spaces.';
  text('fit',fit);
  if(fields.demand.value!==''||!fields.demand.validity.valid){
   demand.hidden=false;
   const diff=count-v.demand;
   text('demand',!fields.demand.validity.valid||!Number.isSafeInteger(v.demand)?'Enter a whole number of cars.':issues.length?'Revise the layout before comparing demand.':(unknown?'If the site can accommodate the rows, ':'For this layout, ')+(diff===0?'every space would be taken.':fmt(Math.abs(diff))+(Math.abs(diff)===1?' space':' spaces')+(diff>0?' spare.':' short.')));
  }
  text('working','Width = 6 × (2 × '+fmt(depth)+' m + '+fmt(aisle)+' m) + '+fmt(station)+' m. Length = '+positions+' × '+fmt(pitch)+' m + 2 × '+fmt(endLane)+' m + '+fmt(crossing)+' m.');
  draw(v,w,h);
 }
 function select(key,reset=false){
  if(site&&!reset)settings[site]=Object.fromEntries(Object.entries(fields).map(([name,input])=>[name,input.value]));
  site=key;
  const init=(!reset&&settings[site])||layouts[site];
  for(const [name,input] of Object.entries(fields))if(name!=='demand')input.value=init[name]??input.defaultValue;
  for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.lot===site));
  const link=find('[data-model]');
  link.href='gumpi-stations.html?site='+site+(site==='north'?'&alignment=shared-north':'');
  link.textContent='See the '+(layouts[site].positions-1)*12+'-space model in 3D →';
  update();
 }
 for(const b of buttons)b.addEventListener('click',()=>select(b.dataset.lot));
 panel.addEventListener('input',update);
 find('[data-defaults]').addEventListener('click',()=>select(site,true));
 for(const link of document.querySelectorAll('[data-compare]'))link.addEventListener('click',()=>select(link.dataset.compare));
 select(new URLSearchParams(location.search).get('lot')==='north'?'north':'mallon');
})();
