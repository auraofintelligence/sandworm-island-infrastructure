import {createWorker} from './mallon-crew.js';
import {shifts,watch,timeLabel,operator,docked} from './mallon-shifts.js?v=2';
import {prefab,staffEntry,threshold} from './mallon-modules.js';
export {prefab};

// Expanded 40 ft double-wing concept from the Sandy Sports Club brief.
// Long dimension east-west. The glass entrance faces the production yard (+Z).
export const rooms={
 front:['Entrance',0,.32,0,.56,.25,16.8,8.1],
 end:['Module ends',prefab.length/2,1.075,0,Math.PI/2,.12,9.4,4.6],
 plan:['Floor plan',0,.3,.32,0,1.565,14.8,10.9],
 reception:['Reception & briefing',2.46,.818,2.03,-.23,.691,8.33,4.65],
 change:['Staff entrance',.08,.79,-3.63,Math.PI+.13,.28,5.65,3.68],
 kitchen:['Lunch & kitchen',-3.68,.67,1.98,.33,.74,5.9,4.49],
 operations:['Operations',3.36,1.04,-1.7,-.14,.49,6.9,4.45],
 handover:['Shift change',2.81,.97,-.95,-.3,.82,9.4,6.1]
};
export function office(T,parent,plot,siteName='MALLON NORTH'){
 const root=new T.Group();root.name='40 ft · Mallon operations';parent.add(root);
 // Keep the existing entrance and ramp landing fixed on each campus.
 const {length:L,width:W,core:C,height:H}=prefab,X=L/2,D=W/2;
 const inset=threshold-3.2,ceiling=2.25,base=.22;
 root.position.set(plot.x,.28,plot.z-inset);
 const group=name=>{const g=new T.Group();g.name=name;root.add(g);return g};
 const shell=group('Timber and steel'),front=group('Glazed facade'),roof=group('Flat roof'),
   inside=group('Workstations and amenities'),privacy=group('Change room screens'),entry=group('Check-in'),
   chassis=group('Three parallel 40 ft floors'),dimensions=group('Office dimensions'),
   desks=group('Three 1200 × 650 mm desktops'),back=group('Staff entry wall'),
   staffDoor=group('Staff sliding door'),screen=group('Privacy partition'),
   wash=group('Private wash and change fittings'),gear=group('Shift equipment'),
   briefing=group('Route briefing booth'),mess=group('Six seat kitchen');
 const black=0x20282c,oak=0xb37c50,cream=0xeee6d6,teal=0x17655c,chrome=0xb0bdbd,
   warm=0xf7b347,grey=0x455258,white=0xf8f7ec,glass=0x9fdade;
 const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(.5,.5,1,24),parts=new Map(),tool=new T.Object3D();
 let layer=shell;
 function shape(geo,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   const key=layer.name+geo.type+(c===glass?'glass':'');
   if(!parts.has(key))parts.set(key,{layer,geo,rows:[],pane:c===glass});
   tool.position.set(x,y,z);tool.rotation.set(rx,ry,rz);tool.scale.set(w,h,d);tool.updateMatrix();
   parts.get(key).rows.push([tool.matrix.clone(),new T.Color(c)])
 }
 const box=(...args)=>shape(cube,...args),round=(...args)=>shape(tube,...args);
 function panel(g,x,y,z,w,h,angle,px=512){
   const image=document.createElement('canvas');image.width=px;image.height=Math.round(px*h/w);
   const map=new T.CanvasTexture(image);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   const obj=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
   obj.position.set(x,y,z);obj.rotation.y=angle;g.add(obj);
   return (fn)=>{fn(image.getContext('2d'),px,image.height);map.needsUpdate=true}
 }
 function sign(text,x,y,z,w,h,angle=0,bg='#123b41'){
   panel(layer,x,y,z,w,h,angle)((ctx,a,b)=>{
     ctx.fillStyle=bg;ctx.fillRect(0,0,a,b);ctx.fillStyle='#fff6dc';
     ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+(b*.62)+'px Arial';
     ctx.fillText(text,a/2,b*.54,a*.9)
   })
 }
 box(0x999c91,0,-.25,inset,plot.width,.06,plot.depth);
 layer=dimensions;
 function planLabel(text,x,y,z,w,h=.46){
   sign(text,x,y,z,w,h);
   layer.children.at(-1).rotation.x=-Math.PI/2
 }
 planLabel(L+' × '+W.toFixed(3)+' m',-3.65,.018,-4.35,4.38,.54);
 planLabel('STAFF',-.32,.018,-4.35,1.19,.38);
 planLabel('CHANGE   /   WASH',-3.46,.04,-3.893,3.05,.31);
 planLabel((L*W).toFixed(2)+' m²',4.05,.018,-4.35,2.85,.54);
 planLabel('KITCHEN   /   LUNCH',-3.58,.018,4.75,4.15);
 planLabel('RECEPTION',1.18,.018,4.75,2.53);
 planLabel('BRIEFING',4.62,.018,4.75,2.55);
 planLabel('OPERATIONS    /    1.20 × 0.65 m desks',3.38,.025,-3.893,4.65,.32);
 for(const z of [-C,0,C]){
   sign(C+' m',-6.84,.018,z,1.85,.44,Math.PI/2);
   dimensions.children.at(-1).rotation.order='YXZ';
   dimensions.children.at(-1).rotation.x=-Math.PI/2
 }
 dimensions.visible=false;
 for(const z of [-C,0,C]){
   layer=chassis;
   box(black,0,-.114,z,L,base-.008,C);
   layer=shell;
   for(let i=0;i<14;i++)box([0xd6b58f,0xd1af8a,0xdabb96][i%3],0,-.004,z+(i-6.5)*C/14,L-.02,.008,C/14-.002);
   layer=roof;
   box(black,0,ceiling+.035,z,L,.07,C);
   box(0x576368,0,ceiling+.085,z,L-.12,.03,C-.105);
   for(let j=0;j<47;j++)box(0x717c7e,(j-23)*.256,H-base-.0105,z,.035,.021,C-.14)
 }
 layer=shell;
 for(const z of [-C/2,C/2]){
   box(grey,0,.003,z,L,.006,.046);
   for(const x of [-5.4,-3,-1,1,3,5.4])round(chrome,x,.014,z,.027,.24,.027,0,0,Math.PI/2)
 }
 // Staff enter from a separate rear landing, opposite the visitor ramp.
 // Slide the opaque panel outside the rear wall, clear of the check-in.
 const {x:door,z:rear}=staffEntry;
 layer=back;
 for(const [a,b] of [[-X+.15,door-.62],[door+.62,X-.15]])
   box(cream,(a+b)/2,ceiling/2,rear+.07,b-a,ceiling,.14);
 for(const s of [-1,1])box(black,door+s*.58,1.02,rear+.07,.08,2.04,.14);
 box(black,door,2.145,rear+.07,1.24,.21,.14);
 box(grey,door+.6,2.095,rear-.06,2.63,.1,.12);
 sign('STAFF   /   ENTRY',door,2.145,rear-.13,1.81,.204,Math.PI);
 box(black,door-.79,1.21,rear-.05,.16,.29,.1);
 box(0x69e7ba,door-.79,1.3,rear-.106,.11,.042,.016);
 box(black,-1.042,1.35,-2.1,.076,.33,.25);
 box(0x69e7ba,-.999,1.38,-2.1,.01,.16,.18);
 box(grey,door,-base/2,rear-.64,1.4,base,1.28);
 const rampAngle=Math.atan(base/2.08);
 box(0x96a1a2,door+1.74,-base/2-.016,rear-.64,Math.hypot(2.08,base),.032,1.28,0,0,-rampAngle);
 for(const s of [-1,1])box(warm,door+1.74,-base/2+.005,rear-.64+s*.62,Math.hypot(2.08,base),.01,.03,0,0,-rampAngle);
 layer=staffDoor;
 box(teal,0,1.028,rear-.049,1.15,2.02,.066);
 for(const side of [-1,1])box(chrome,side*.545,1.028,rear-.091,.026,2.02,.018);
 sign('STAFF ONLY',0,1.58,rear-.084,.98,.18,Math.PI);
 staffDoor.position.x=door;
 layer=shell;
 for(const side of [-1,1]){
   const x=side*(X-.075);
   // The end elevation exposes the three frames and the two fold lines.
   for(const z of [-D+.06,-C/2,C/2,D-.06])box(black,x,ceiling/2,z,.15,ceiling,.12);
   for(const [bay,z] of [-C,0,C].entries()){
     const left=z-C/2+(bay===0?.12:.06),right=z+C/2-(bay===2?.12:.06);
     for(let i=0;i<15;i++){
       const slats=bay===2&&i>=5&&i<13?[[left,z-.78],[z+.78,right]]:[[left,right]];
       for(const [a,b] of slats)box([0xad7148,0xb87c4d,0xc58e60,0xbb7f52][(i+2)%4],x,.075+i*.15,(a+b)/2,.13,.147,b-a)
     }
     sign('0'+(bay+1)+'   /   '+C+' m',side*X,2.105,z,1.59,.225,side*Math.PI/2,'#19272d')
   }
   box(glass,x,1.35,C,.026,1.15,1.5);
   for(const z of [C-.78,C,C+.78])box(black,x,1.35,z,.15,1.2,.055);
   for(const y of [.75,1.95])box(black,x,y,C,.15,.058,1.65)
 }
 // Roof, downlights and front curtain wall can be lifted out of the view.
 layer=roof;
 for(const x of [-4.6,-2.4,0,2.4,4.6])for(const z of [-C,0,C])round(0xffedbc,x,ceiling-.02,z,.31,.04,.31);
 layer=front;
 const posts=[-X+.15,-4.23,-2.63,-1.13,.49,2.28,4.08,X-.15];
 posts.forEach((x,i)=>{
   if(i&&i<posts.length-1)box(black,x,1.025,D-.07,.098,2.05,.135);
   if(i&&i!==4)box(glass,(x+posts[i-1])/2,1.08,D-.07,x-posts[i-1]-.098,1.94,.018)
 });
 for(const [a,b] of [[posts[0],-1.13],[.49,posts.at(-1)]])box(black,(a+b)/2,.055,D-.07,b-a,.11,.14);
 box(black,0,2.15,D-.07,L-.30,.2,.14);
 sign('SANDWORM    /    '+siteName,-.32,2.15,D+.004,3.55,.19,0,'#19272d');
 for(const s of [-1,1]){
   const x=-.32+s*1.26;
   box(glass,x,1.025,D+.03,.95,2.04,.025);
   for(const edge of [-.47,.47])box(chrome,x+edge,1.025,D+.03,.04,2.04,.05);
   box(chrome,x-s*.37,1.1,D+.063,.028,.53,.042)
 }
 box(0x96a1a2,-.32,-.125,threshold+1.04,1.56,.032,2.096,.105);
 for(const s of [-1,1])box(warm,-.32+s*.765,-.104,threshold+1.04,.03,.022,2.096,.105);
 layer=shell;
 // Split-system outdoor condenser, fan grille and service lines.
 box(0x777e7a,X+.42,-.14,-1.1,.68,.16,1.42);
 box(white,X+.42,.38,-1.1,.5,.88,1.24);
 round(black,X+.68,.38,-1.26,.71,.04,.71,0,0,Math.PI/2);
 for(let j=-7;j<=7;j++)box(chrome,X+.71,.38+.044*j,-1.26,.02,.016,2*Math.sqrt(.35**2-(.044*j)**2));
 for(const z of [-1.16,-1.04])round(cream,X+.12,.96,z,.05,2.04,.05);
 for(const x of [-5.03,-2.03,2.98,5.08]){
   round(0x84604c,x,-.025,D+.51,.52,.39,.52);
   for(let j=0;j<9;j++)round(j%2?0x507544:0x769748,x+.105*Math.cos(j*2),.31,D+.51+.1*Math.sin(j*2),.102,.42,.07,.47*Math.sin(j*2),0,-.51*Math.cos(j*2))
 }
 layer=screen;
 // Full-height solid partition screens both private doors. The aisle
 // opens directly into operations at its east end.
 box(cream,-2.51,ceiling/2,.654,5.50,ceiling,.092);
 for(let i=0;i<36;i++)box(oak,-5.18+i*.15,1.12,.715,.088,2.24,.03);
 sign('RECEPTION   →',-.719,1.56,.735,1.615,.25);
 layer=inside;
 box(white,-3.15,2.025,.87,1.12,.322,.28);
 box(black,-3.15,1.92,1.016,.974,.061,.02);box(0x56ddbd,-2.71,2.05,1.017,.06,.018,.014);
 box(white,-.94,2.025,-2.59,.28,.322,1.12);
 box(black,-.794,1.92,-2.59,.02,.061,.974);box(0x56ddbd,-.793,2.05,-2.15,.014,.018,.06);
 function chair(x,z,yaw=0){
   const s=Math.sin(yaw),c=Math.cos(yaw);
   box(grey,x,.424,z,.47,.07,.449,0,yaw);
   box(grey,x-s*.22,.68,z-c*.22,.465,.472,.05,0,yaw);
   round(black,x,.21,z,.065,.39,.065);round(black,x,.026,z,.43,.042,.43)
 }
 function monitor(x,z,yaw=0){
   round(black,x,.762,z,.167,.02,.167);
   box(black,x,.904,z,.04,.29,.04);
   box(black,x,1.084,z,.636,.377,.048,0,yaw);
   box(black,x+.33*Math.sin(yaw),.755,z+.33*Math.cos(yaw),.433,.018,.145,0,yaw);
   return panel(inside,x+.026*Math.sin(yaw),1.084,z+.026*Math.cos(yaw),.60,.338,yaw,256)
 }
 // Each door leads to a private, single-user wash and change suite.
 // The architectural cutaway shows fixtures. The roster never draws an
 // occupant behind either door and the room cameras stay in shared spaces.
 layer=privacy;
 box(cream,-3.46,1.125,-3.462,4.76,2.25,.086);
 for(const edge of [-5.84,-3.46,-1.08])box(cream,edge,1.125,-2.06,.086,2.25,2.795);
 for(const x of [-4.65,-2.27]){
   const title=x<-3?'01':'02';
   for(const side of [-1,1])box(cream,x+side*.846,1.125,-.728,.648,2.25,.086);
   box(cream,x,2.16,-.728,1.06,.18,.086);
   box(black,x,1.04,-.695,1.06,2.08,.03);
   box(teal,x,1.014,-.66,.978,2.028,.04);
   box(chrome,x+.36,1,-.625,.14,.04,.03);
   sign('CHANGE   /   '+title,x,2.15,-.682,1.56,.15);
   sign('STAFF ONLY',x,1.51,-.635,.84,.155);
 }
 layer=wash;
 for(const x of [-4.65,-2.27]){
   box(0x84a3a6,x,.012,-2.095,2.28,.024,2.636);
   for(let j=0;j<7;j++)box(0xc0d6d5,x,.025,-3.1+j*.334,2.28,.002,.006);
   for(let j=0;j<6;j++)box(0xc0d6d5,x+(j-2.5)*.328,.025,-2.095,.006,.002,2.63);
   // Recessed shower, drain, shower arm, side screen and towel rail.
   box(white,x-.596,.055,-2.876,1.04,.055,1.045);
   box(0xbedbdd,x-.596,.084,-2.876,.948,.008,.95);
   round(grey,x-.82,.093,-3.1,.112,.01,.112);
   box(0x568689,x-.044,.925,-2.878,.044,1.794,1.067);
   box(chrome,x-.044,1.83,-2.878,.05,.028,1.08);
   box(chrome,x-.575,1.145,-3.38,.03,1.6,.04);
   box(chrome,x-.575,1.95,-3.14,.03,.03,.51);
   round(grey,x-.575,1.924,-2.92,.22,.04,.22);
   box(chrome,x-.01,1.37,-2.873,.045,.028,.69);
   box(0xf4d091,x+.026,1.122,-2.903,.03,.51,.435);
   // WC and compact hand basin on the opposite wall.
   box(white,x+.538,.5,-3.30,.44,.8,.19);
   round(white,x+.538,.235,-3.014,.392,.421,.51);
   round(0x93b1b0,x+.538,.45,-3.014,.275,.01,.36);
   box(oak,x+.924,.42,-2.01,.435,.8,.635);
   box(white,x+.904,.86,-2.01,.48,.097,.661);
   round(0x93b1b0,x+.86,.916,-2.01,.302,.02,.427);
   box(chrome,x+1.046,1.04,-2.01,.038,.26,.038);
   box(chrome,x+.96,1.16,-2.01,.19,.035,.035);
   box(0xaeced5,x+1.131,1.523,-2.01,.021,.661,.633);
   // Dry bench, hooks and lockers outside the splash zone.
   box(black,x-.944,.196,-1.44,.324,.38,.99);
   for(let j=0;j<4;j++)box(oak,x-1.084+.092*j,.425,-1.44,.083,.064,1);
   for(let j=0;j<3;j++){
     const z=-1.765+j*.314;
     box(teal,x-.98,1.72,z,.31,.5,.295);
     box(chrome,x-.812,1.65,z,.026,.098,.025);
     box(black,x-1.073,1.2,z,.116,.036,.036)
   }
 }
 layer=inside;
 // Kitchen along the end wall. Six people can share a meal at changeover.
 const galley=-X+.46;
 box(0x27494b,galley,.444,2.0,.61,.888,2.88);
 box(white,galley+.03,.92,2,.673,.065,2.88);
 for(let i=0;i<6;i++)box(chrome,galley+.313,.75,.89+i*.44,.04,.03,.207);
 box(grey,galley+.016,.956,1.92,.4,.02,.62);
 round(chrome,galley-.224,1.089,1.92,.035,.302,.035);box(chrome,galley-.124,1.23,1.92,.215,.034,.034);
 box(black,galley-.064,1.16,2.9,.37,.415,.414);round(cream,galley+.206,1.015,2.9,.108,.125,.108);
 box(chrome,galley-.014,1.353,1.05,.51,.792,.55);box(black,galley+.247,1.46,1.05,.03,.035,.54);
 layer=mess;
 const lunch=-2.899;
 box(0x254546,lunch,.208,1.055,2.193,.403,.58);
 box(teal,lunch,.668,.801,2.235,.753,.134);
 box(oak,lunch,.745,1.99,2.065,.065,.839);
 for(const side of [-1,1])box(black,lunch+side*.788,.354,1.99,.082,.706,.58);
 for(let j=-1;j<=1;j++){
   const x=lunch+j*.691;
   box(0x479787,x,.448,1.104,.671,.095,.48);
   chair(x,2.96,Math.PI);
   round(white,x,.786,1.787,.267,.016,.267);
   round(0xffdfa3,x+.195,.846,2.157,.111,.134,.111);
   round(0x472619,x+.195,.915,2.157,.086,.006,.086)
 }
 sign('BREAK ROOM',-2.55,1.47,.735,1.65,.206);
 // Boots and radios are collected beside the staff door. Keep the path
 // through to the consoles and towards the screened changing doors clear.
 layer=gear;
 for(let i=0;i<3;i++){
   const z=-3.008+i*.484;
   box(0x214547,.64,.931,z,.487,1.84,.456);
   for(let j=0;j<3;j++){
     box(0x38827e,.387,.772+j*.409,z,.027,.384,.415);
     box(chrome,.364,.766+j*.409,z+.106,.025,.069,.023);
     box(j===1?warm:white,.365,.868+j*.409,z-.066,.023,.042,.15)
   }
   for(const side of [-1,1])box(black,.394,.23,z+.092*side,.346,.236,.145)
 }
 box(black,.62,.83,-1.424,.514,1.66,.425);
 for(let i=0;i<5;i++){
   box(grey,.62,.21+i*.311,-1.202,.456,.238,.036);
   for(let j=0;j<5;j++)box(j===4?warm:0x65eec2,.466+j*.078,.256+i*.311,-1.179,.038,.02,.016)
 }
 layer=inside;
 // Reception faces the central entrance aisle.
 layer=entry;
 box(teal,.91,.352,2.24,.26,.704,1.12);box(oak,1.17,.724,2.24,.65,.04,1.2);
 for(let j=0;j<10;j++)box(oak,.763,.352,1.754+.108*j,.034,.65,.04);
 sign('RECEPTION',.746,.5,2.24,.98,.16,-Math.PI/2);
 sign('RECEPTION',.91,.52,2.804,.54,.105);
 chair(1.85,2.24,-Math.PI/2);
 box(black,1.08,.914,2.24,.054,.336,.573);box(black,1.4,.753,2.24,.14,.016,.412);
 layer=inside;
 // Ops wall, handover log and three separate consoles.
 box(teal,3.28,1.103,-D+.182,5.07,2.2,.084);
 box(black,3.38,1.653,-D+.266,4.44,.981,.084);
 const wall=panel(inside,3.38,1.653,-D+.312,4.36,.91,0,1024);
 for(const {desk:x} of shifts){
   layer=desks;
   box(oak,x,.711,-1.542,1.2,.064,.65);
   layer=inside;
   for(const s of [-1,1])box(black,x+s*.52,.339,-1.542,.055,.678,.525)
 }
 const chairs=shifts.map(({desk:x,name})=>{
   const seat=new T.Group();seat.name=name+' console chair';seat.position.z=docked;inside.add(seat);
   layer=seat;chair(x,0,Math.PI);layer=inside;
   return seat
 });
 const consoles=shifts.map(({desk:x})=>monitor(x,-1.638));
 // The same booth works for a visitor, a training pair or five people
 // reviewing a route. The plan screen is set into the table between them.
 layer=briefing;
 box(0x1c4949,4.263,.009,2.085,3.148,.014,2.75);
 for(const side of [-1,1]){
   const z=2.092+side*.991;
   box(0x794d38,4.57,.202,z,2.283,.38,.513);
   box(0x306467,4.57,.702,z+side*.231,2.32,.761,.102);
   for(let j=-1;j<=1;j++){
     box(0x4b918f,4.57+j*.752,.451,z,.733,.113,.505);
     box(0x397675,4.57+j*.752,.741,z+.209*side,.729,.512,.1)
   }
 }
 box(oak,4.568,.747,2.092,1.989,.062,.855);
 for(const side of [-1,1])box(grey,4.568+side*.69,.377,2.092,.102,.71,.526);
 box(black,4.568,.788,2.092,1.619,.024,.741);
 const routeMap=panel(briefing,4.568,.802,2.092,1.558,.694,0,640);
 briefing.children.at(-1).rotation.x=-Math.PI/2;
 routeMap((ctx,w,h)=>{
   ctx.fillStyle='#092735';ctx.fillRect(0,0,w,h);
   ctx.fillStyle='#89f6db';ctx.font='bold 25px Arial';ctx.fillText('DUNWICH     /     LOOP',32,40);
   const loop=[[.12,.46],[.28,.28],[.71,.28],[.89,.52],[.68,.8],[.29,.8]];
   ctx.lineWidth=9;ctx.strokeStyle='#60efc6';ctx.beginPath();
   for(const [x,z] of [...loop,loop[0]])ctx.lineTo(x*w,z*h);
   ctx.stroke();ctx.fillStyle='#ffcb6f';
   for(const [x,z] of loop)ctx.fillRect(x*w-12,z*h-12,24,24)
 });
 // Storage under the video wall, reference binders and charging docks.
 layer=inside;
 box(0x1f3e44,3.455,.352,-3.025,4.664,.69,.46);
 box(oak,3.455,.738,-3.025,4.675,.077,.495);
 for(let i=0;i<8;i++){
   box(i%2?0x366164:0x325455,1.424+i*.58,.351,-2.78,.556,.63,.021);
   box(chrome,1.42+i*.58,.58,-2.757,.134,.027,.031)
 }
 for(let i=0;i<7;i++)box([warm,white,teal][i%3],1.29+i*.079,.926,-3,.067,.285,.209);
 for(let i=0;i<4;i++){
   box(0x151e25,4.98+.191*i,.859,-3.0,.131,.148,.181);
   box(0x9ef5b4,4.98+.191*i,.866,-2.907,.083,.012,.009)
 }
 for(const [x,z] of [[2.832,3.176],[-1.4,.979]]){
   round(0xb76841,x,.229,z,.401,.457,.402);
   for(let i=0;i<7;i++)round(i%2?0x679555:0x417452,x+.117*Math.sin(i*1.8),.639,z+.106*Math.cos(i*1.8),.104,.472,.081,.5*Math.cos(i*1.8),0,-.5*Math.sin(i*1.8))
 }
 for(const {layer:g,rows,geo,pane} of parts.values()){
   const mat=new T.MeshStandardMaterial({roughness:pane?.12:.72,transparent:pane,opacity:pane?.135:1,depthWrite:!pane});
   const m=new T.InstancedMesh(geo,mat,rows.length);
   rows.forEach(([a,b],i)=>{m.setMatrixAt(i,a);m.setColorAt(i,b)});
   m.castShadow=!pane;m.receiveShadow=!pane;g.add(m)
 }
 const crew=shifts.map((s,i)=>createWorker(T,s.colour,i)),host=createWorker(T,0x218f85,3);
 for(const w of crew)root.add(w.root);
 host.root.position.set(1.85,0,2.24);host.root.rotation.y=-Math.PI/2;entry.add(host.root);
 const light=new T.PointLight(0xffdda4,1,8);light.position.set(0,2.11,.4);root.add(light);
 let stamp='';
 function update(t,sim,cfg){
   const state=watch(t),{index,light:daylight,minute}=state;
   host.pose({seated:true,typing:1,phase:minute});
   light.intensity=.35+1.45*(1-daylight);
   let doorOpen=0;
   crew.forEach((w,i)=>{
     const p=operator(t,shifts[i]);
     chairs[i].position.z=p?.chair??docked;
     w.root.visible=!!p;
     if(p){
       const proximity=Math.max(0,Math.min(1,(1.26-Math.abs(p.z-rear))/.62));
       if(Math.abs(p.x-door)<.57)doorOpen=Math.max(doorOpen,proximity*proximity*(3-2*proximity));
       w.root.position.set(p.x,0,p.z);w.root.rotation.y=p.yaw;w.pose(p)
     }
   });
   staffDoor.position.x=door+1.22*doorOpen;
   const label=timeLabel(t);
   if(stamp!==label){
     stamp=label;
     const active=shifts[index].name.toUpperCase();
     wall((ctx,w,h)=>{
       ctx.fillStyle='#071f29';ctx.fillRect(0,0,w,h);
       ctx.fillStyle='#85efd4';ctx.font='bold 30px Arial';
       ctx.fillText(siteName+'     /     '+active+' WATCH      +      '+label,32,48);
       ctx.fillStyle='#f8c36d';ctx.fillText('SIMULATION',795,48);
       const cure=sim.active.filter(j=>j.stage==='cure').length;
       for(const [i,[name,value]] of [['INSTALLED',(sim.done*sim.plan.width).toFixed(1)+' m'],['CURING',cure+' sets'],['DRIVES',cfg.machines],['RING ORDER',sim.plan.rings]].entries()){
         const x=32+i*249;ctx.fillStyle='#aec8ca';ctx.font='22px Arial';ctx.fillText(name,x,108);
         ctx.fillStyle='#fff';ctx.font='bold 48px Arial';ctx.fillText(value,x,171,226)
       }
     });
     consoles.forEach((paint,i)=>paint((ctx,w,h)=>{
       ctx.fillStyle='#09232d';ctx.fillRect(0,0,w,h);ctx.fillStyle=i===index?'#63f4c9':'#ffce82';ctx.font='bold 18px Arial';
       ctx.fillText(['DRIVE  /  LOOP','LINER  /  STOCK','SPOIL  /  RETURN'][i],12,26);
       ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=4;ctx.beginPath();
       for(let k=0;k<26;k++)ctx.lineTo(10+9*k,83+12*Math.sin(k*.6+i)+6*Math.sin(k*4+minute));
       ctx.stroke();ctx.fillText(i===index?'CONTROL':'REVIEW',12,132)
     }))
   }
   return state
 }
 function camera(room){
   const [,x,y,z,...rest]=rooms[room];
   return [x+root.position.x,y+root.position.y,z+root.position.z,...rest]
 }
 // Keep even a close orbit outside the permanent enclosure. The camera
 // moves out along its existing sight line, leaving the target unchanged.
 const staffZone=new T.Box3(new T.Vector3(-5.84,0,-D),new T.Vector3(-1.08,2.25,-.61))
   .expandByScalar(.24).translate(root.position);
 const orbit=new T.Ray();
 function protectPrivacy(position,target){
   if(staffZone.containsPoint(position)){
     orbit.origin.copy(position);orbit.direction.subVectors(position,target).normalize();
     orbit.intersectBox(staffZone,position)
   }
 }
 function show(room){
   roof.visible=front.visible=!room||room==='front'||room==='end'||room==='change';
   dimensions.visible=room==='plan';
   staffDoor.position.x=door;
   inside.visible=true;light.visible=!!room;
   for(const w of crew)w.root.visible=false
 }
 return {root,show,camera,update,protectPrivacy}
}
