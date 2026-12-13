import {profile} from './station-profile.js';
// Coordinates are local metres. +X runs towards town on the Queensland sheet.
// Track metres run across the forecourt, along -Z. The hall shaft stays put.
const x=62,z=-34;
export const platformSite={x,z,faceX:x+4.85,backX:x-profile.spacing-profile.platformWidth/2,westZ:z-45,eastZ:z+45};
export const railPoint=(along,depth=profile.trackZ)=>[x+depth-profile.trackZ,z-along];
export const walk=[[3.1,17.2],[3.1,21.9],[8,21.9],[10,18],[platformSite.backX,z+24],[x-profile.spacing,z+24]];
// Bent approaches illustrate how both ends return inland. Endpoints are on the
// island within this block. The surveyed alignment and curve radii remain open.
export const alignment=[
 [185,1],[149,3],[120,12],[97,18],[83,18.4],[72,17],[64,15],[x,z+46],[x,z+45],[x,z+34],
 [x,z],[x,z-34],[x,z-45],[x,z-46],[65,-84],[71,-85],[81,-85.5],[95,-81],[116,-73],[144,-65],[185,-57]
];
export const toRailCamera=([angle,tilt,a,y,d,height])=>{
 const [xx,zz]=railPoint(a,d);
 return [angle+Math.PI/2,tilt,xx,y,zz,height]
};

export function junnerLink(T,g,life){
 const deck=profile.deck,front=platformSite.backX;
 const mat=(color,lit=.24)=>new T.MeshStandardMaterial({color,roughness:.63,emissive:color,emissiveIntensity:lit});
 const lamp=new T.MeshBasicMaterial({color:0xffedc1,toneMapped:false});
 const sand=mat(0xd7cfbf,.51),wood=mat(0xb97843,.37),brass=mat(0xffaf32,.6),
       steel=mat(0x364856),dark=mat(0x0e2936),wall=mat(0xedece6,.4),aqua=mat(0x08a6ac,.53);
 const cube=new T.BoxGeometry();
 function box(m,x,y,z,w,h,d,angle=0){
   const node=new T.Mesh(cube,m);node.scale.set(w,h,d);
   node.position.set(x,y,z);node.rotation.y=angle;node.receiveShadow=true;g.add(node);return node
 }
 function label(txt,x,y,z,w,h,angle){
   const c=document.createElement('canvas');c.width=1024;c.height=160;
   const cv=c.getContext('2d');cv.fillStyle='#09283a';cv.fillRect(0,0,1024,160);
   cv.fillStyle='#fec372';cv.fillRect(0,150,1024,10);cv.fillStyle='#fff';
   cv.font='600 79px Arial';cv.textAlign='center';cv.fillText(txt,512,106,956);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
   const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false}));
   o.position.set(x,y,z);o.rotation.y=angle;g.add(o)
 }
 // A level, lit passage from the bottom of the original lift to the rear platform wall.
 box(sand,-.5,deck-.55,18.25,21,1.1,12.5);
 box(wood,-.5,deck+1.2,11.94,21,2.4,.2);
 box(steel,-10.91,deck+1.2,18.25,.18,2.4,12.5);
 box(steel,9.91,deck+1.2,13.75,.18,2.4,3.5);
 box(steel,9.91,deck+1.2,22.55,.18,2.4,3.9);
 box(steel,-.5,deck+.36,24.4,21,.72,.12);
 for(let i=-10;i<10;i+=.53)box(i%2?wood:brass,i,deck+1.2,12.12,.06,2.4,.1);
 for(let i=-10;i<=9;i+=1.8)box(lamp,i,deck+.84,24.4,1.68,.043,.05);
 label('Platform   →',7.6,deck+1.83,14.22,3.6,.55,0);
 const from=walk[3],to=walk[4];
 const dz=to[1]-from[1],dx=to[0]-from[0],angle=-Math.atan2(dz,dx),len=Math.hypot(dz,dx);
 const pt=(t,d)=>[from[0]+dx*t,from[1]+dz*t+d];
 const half=2.5;
 function slab(m,lo,hi,y,h,d0=-half,d1=half){
   const p=[pt(lo,d0),pt(hi,d0),pt(hi,d1),pt(lo,d1)].map(([a,b])=>new T.Vector2(a,-b));
   const geo=new T.ExtrudeGeometry(new T.Shape(p),{depth:h,bevelEnabled:false});
   const obj=new T.Mesh(geo,m);obj.rotation.x=-Math.PI/2;obj.position.y=deck+y;g.add(obj)
 }
 slab(sand,0,1,-.5,.50);
 slab(steel,0,1,profile.ceiling,.19);
 for(const sign of [-1,1]){
   const e=sign*half;
   slab(wall,0,1,0,profile.ceiling,e-.06,e+.06);
   for(const h of [.21,1.1,2.2])slab(h>2?lamp:wood,0,1,h,.11,e-.12,e+.12);
   slab(brass,0,1,.008,.013,sign*1.85-.1,sign*1.85+.1);
   slab(lamp,0,1,2.37,.03,sign*1.6-.09,sign*1.6+.09);
 }
 for(let i=0;i<20;i++){
   const t=(i+.5)/20;
   const [x0,z0]=pt(t,0);box(steel,x0,deck+.008,z0,.02,.012,5.7,angle);
   for(const sign of [-1,1]){
     const [a,b]=pt(t,sign*(half-.14));
     box(i%4===0?aqua:wood,a,deck+1.2,b,.12,2.39,.13,angle)
   }
 }
 for(let i=0;i<3;i++){
   const [a,b]=pt(.22+i*.29,0);
   const light=new T.PointLight(0xffefd9,7,10,2);
   light.position.set(a,deck+2.23,b);g.add(light);
   box(dark,a,deck+2.213,b,.14,.31,1.96,angle);
   label('↑   Train',a-.1,deck+2.213,b+.07,1.9,.302,angle-Math.PI/2);
   label('↑   SeaLink',a+.1,deck+2.213,b-.07,1.9,.302,angle+Math.PI/2)
 }
 for(let i=0;i<11;i++){
   const d=(i%2?-1:1)*(.7+(i%4)*.27);
   const [a,b]=pt(.02,d),[c,e]=pt(.98,d);
   life.addPerson(g,a,deck,b,c,e,8383+i*11)
 }
 life.addPerson(g,3.1,deck,21.2,8.3,21.2,224);
 const l=new T.PointLight(0xffdfb4,17,13,2);l.position.set(3,-11.57,20.5);g.add(l);
}

// Project the proposed route from the same local coordinates as the moving train.
// Labels stay upright while the model rotates. The diagram follows camera zoom.
export function routeOverlay(T,layer){
 const ctx=layer.getContext('2d');
 const path=new T.CatmullRomCurve3(alignment.map(([a,b])=>new T.Vector3(a,0,b)));
 const line=path.getPoints(224),walkway=walk.map(([a,b])=>new T.Vector3(a,0,b));
 const point=new T.Vector3();
 return function render(camera,train){
   const w=layer.clientWidth,h=layer.clientHeight,dpr=Math.min(2,window.devicePixelRatio);
   if(!w||!h)return;
   if(layer.width!==Math.round(w*dpr)||layer.height!==Math.round(h*dpr)){
     layer.width=Math.round(w*dpr);layer.height=Math.round(h*dpr);
   }
   ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
   const scale=Math.min(1.22,Math.max(.72,w/1100));
   const aqua='#83ffdc',yellow='#ffd06a',dark='#03232d';
   const project=v=>{point.copy(v).project(camera);return [(1+point.x)*w/2,(1-point.y)*h/2]};
   const xy=(a,b)=>project(new T.Vector3(a,0,b));
   ctx.lineCap='round';ctx.lineJoin='round';
   function stroke(pts,tint,size,dash=[]){
     ctx.beginPath();ctx.setLineDash(dash);
     for(let i=0;i<pts.length;i++)ctx[i?'lineTo':'moveTo'](...pts[i]);
     ctx.strokeStyle=tint;ctx.lineWidth=scale*size;ctx.stroke();ctx.setLineDash([])
   }
   function dot([px,py],r,c){
     ctx.beginPath();ctx.arc(px,py,r*scale,0,2*Math.PI);ctx.fillStyle=c;ctx.fill();ctx.strokeStyle=dark;ctx.lineWidth=scale*2;ctx.stroke()
   }
   const placed=[];
   function tag([a,b],title,colour,dx,dy){
     if(a<0||b<0||a>w||b>h)return;
     const font=Math.max(11,Math.round(13*scale));
     ctx.font='650 '+font+'px "Segoe UI",sans-serif';
     const tw=ctx.measureText(title).width+font*1.6,th=font*2.13;
     const cx=Math.min(w-tw/2-9,Math.max(tw/2+9,a+dx*scale)),cy=b+dy*scale;
     if(placed.some(([x,y,width])=>Math.abs(x-cx)<(tw+width)*.5+5&&Math.abs(y-cy)<th+4))return;
     placed.push([cx,cy,tw]);stroke([[a,b],[cx,cy]],dark,3);stroke([[a,b],[cx,cy]],colour,1.6);
     dot([a,b],5,colour);
     ctx.fillStyle=dark;ctx.strokeStyle=colour;ctx.lineWidth=1;
     ctx.beginPath();ctx.roundRect(cx-tw/2,cy-th/2,tw,th,th/2);ctx.fill();ctx.stroke();
     ctx.fillStyle=colour;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(title,cx,cy-.3)
   }
   const track=line.map(project),foot=walkway.map(project);
   stroke(track,dark,8);stroke(track,aqua,4);
   stroke(foot,dark,6.8);stroke(foot,yellow,3.4,[5,5]);
   const left=xy(...railPoint(34)),right=xy(...railPoint(-34));
   stroke([left,right],dark,13);stroke([left,right],aqua,9);
   const start=Math.max(-34,train-19.9),stop=Math.min(34,train+19.9);
   if(stop>start)stroke([xy(...railPoint(start)),xy(...railPoint(stop))],dark,5.2);
   tag(track.at(-1),'To One Mile',aqua,-73,18);
   tag(track[0],'To Mallon St',aqua,77,18);
   tag(foot[0],'Lift to hall',yellow,63,18);
   tag(xy(x,z),'Junner Street',aqua,0,-29);
   if(w>650&&h>495)tag(foot[4],'Walk to train',yellow,-118,53)
 }
}
