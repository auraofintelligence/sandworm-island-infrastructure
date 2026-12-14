import {profile} from './station-profile.js';
import {junner,walk} from './junner-path.js?v=pods';
export {platformSite,railPoint,walk,toRailCamera} from './junner-path.js?v=pods';

export function junnerLink(T,g,life){
 const deck=profile.deck;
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
 const dz=to[1]-from[1],dx=to[0]-from[0],angle=-Math.atan2(dz,dx);
 const pt=(t,d)=>[from[0]+dx*t,from[1]+dz*t+d];
 const half=junner.passageWidth/2;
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
   label('↑   Pods',a-.1,deck+2.213,b+.07,1.9,.302,angle-Math.PI/2);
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
