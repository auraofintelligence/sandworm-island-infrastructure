// The strip behind Yabby Street changes level. The rise is illustrative,
// guided by the supplied street views, pending surveyed levels.
import {garden} from './station-trees.js';

const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const foot=x=>11.15+.42*Math.sin(.43*x)+.24*Math.sin(1.21*x);
const crest=x=>3.47+.16*Math.sin(.165*x)+.14*Math.sin(.063*x);
export function bankHeight(x,z){
 if(x< -15||x>100||z<=10.2||z>32)return 0;
 const slope=(z-foot(x))/(6.2+Math.sin(.32*x)+.5*Math.cos(.7*x));
 const up=smooth(slope),east=smooth((x-14)/6.8);
 const texture=.06*Math.sin(2.18*z+.8*x)+.045*Math.cos(1.53*x-.4*z);
 // Keep the entrance on the flat, with the bank returning behind it.
 const back=smooth((z-26.6)/5.4);
 const rise=(crest(x)-.55)*up+texture*4*up*(1-up)+.55*smooth((z-15)/10);
 return east*rise+(1-east)*back*crest(x);
}

export function oneBank({T,g,b,mesh,tex,M,earth}){
 let seed=1439;
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const litter=tex(512,512,(c,w,h)=>{
   c.fillStyle='#d9d3bd';c.fillRect(0,0,w,h);
   for(let i=0;i<17800;i++){
     const x=r()*w,y=r()*h;
     c.fillStyle=['#45433838','#e9ddac51','#fff9db81','#45381c32'][i%4];
     c.beginPath();c.ellipse(x,y,.3+r()*1.4,.5+4*r(),Math.PI*r(),0,Math.PI*2);c.fill();
   }
   for(let i=0;i<1100;i++){
     c.strokeStyle=i%2?'#6e4d2860':'#ffecaa73';
     const x=r()*w,y=r()*h;
     c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+r()*12-6,y-4,x+r()*20-10,y+r()*16-8);c.stroke();
   }
 });
 const ground=M(0xffffff,{map:litter,bumpMap:litter,bumpScale:.058,vertexColors:true,roughness:.98});
 const cut=earth.clone();cut.side=T.DoubleSide;
 const mud=new T.Color(0x756144),grass=new T.Color(0x799249),shade=new T.Color(0x374527),grit=new T.Color(0xbba583);
 function grid(nx,nz,point,isCut=false){
   const p=[],uv=[],indices=[],colors=[];
   for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
     const [x,y,z]=point(i/nx,j/nz);
     if(isCut){
       p.push(x,y,z);uv.push(((x===100||x===-15?z:x)+46)/92,1-y/18);
     }else{
       p.push(x,y+.013,z);uv.push(x/5.3,(z+.25*y)/5.3);
       const front=z-foot(x),behind=smooth((z-18+.65*Math.sin(.561*x))/5)*smooth((x-14)/10);
       const color=grit.clone().lerp(mud,smooth(front+1.1))
         .lerp(shade,smooth((front-.36)/3)*(.53+.23*Math.sin(.61*x+.9*z)))
         .lerp(grass,behind).multiplyScalar(.84+.19*r()+.08*Math.sin(x+z));
       colors.push(color.r,color.g,color.b)
     }
     if(i&&j){
       const a=j*(nx+1)+i;
       indices.push(a-nx-2,a-1,a,a-nx-2,a,a-nx-1)
     }
   }
   const geom=new T.BufferGeometry();
   geom.setAttribute('position',new T.Float32BufferAttribute(p,3));
   geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   if(colors.length)geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   geom.setIndex(indices);geom.computeVertexNormals();
   const o=mesh(geom,isCut?cut:ground,0,0,0);
   o.name=isCut?'One Mile soil section':'Yabby Street bank';o.userData.dynamic=true;
 }
 const surface=(x,z)=>[x,bankHeight(x,z),z];
 const side=(x,z,t)=>[x,t*(bankHeight(x,z)+.013),z];
 grid(172,41,(s,t)=>surface(14+s*86,10.2+t*16.4));
 grid(230,15,(s,t)=>surface(-15+s*115,26.6+t*5.4));
 grid(230,1,(s,t)=>side(-15+s*115,32,t),true);
 grid(41,1,(s,t)=>side(100,10.2+s*16.4,t),true);
 grid(15,1,(s,t)=>side(100,26.6+s*5.4,t),true);
 grid(15,1,(s,t)=>side(-15,26.6+s*5.4,t),true);

 // Build the trees in separate local strips so the rise can be applied to
 // roots and undergrowth without bending the trunks or shifting the crowns.
 const plants=new T.Group(),flora=garden(T,plants,521),anchors=[];
 plants.name='Cemetery tree belt';
 function plant(x,z,h,rx=0,rz=0){
   const n=anchors.length;
   anchors.push([x,bankHeight(x,z),z,!!h]);
   if(h)flora.gum(40*n,0,h,n);
   else flora.bed(40*n,0,rx,rz,n);
 }
 for(const [x,z,h] of [
   [-10.5,29.65,6.7],[-3.4,29.7,6.3],[4.7,29.9,7.4],[12,29.7,6.1],
   [17.8,17,6.4],[19.7,23,9.2],[25,14,11],[28,20,8],[32,16,10.9],
   [37.5,20,12],[40.5,13.8,6.2],[47,16.2,12],[53.2,19,8.3],
   [56.6,13.5,11.9],[62,17,9.5],[66.5,14.1,6.6],[71,20.8,12.1],
   [75,15.8,10.7],[80,12.8,6.3],[83,19,11.7],[89.5,14.8,10.9],[95,18.4,10.2],
   [49,27.5,9.8],[93,26.1,6.4]
 ])plant(x,z,h);
 for(let i=0;i<22;i++)plant(18.5+i*3.7+r(),14.8+4.1*r(),3.7+r()*3.7);
 for(let i=0;i<20;i++)plant(-13.2+i*1.57,27.9+2.66*r(),0,1.08+r()*.57,.82+r()*.31);
 for(let i=0;i<45;i++){
   const x=16+i*1.83+.7*r(),z=foot(x)+1.05+6.86*r();
   plant(x,z,0,1.15+.67*r(),.8+.6*r());
 }
 for(let i=0;i<42;i++)plant(16+i*1.98,12.2+r()*1.5,0,.88+.67*r(),.82);
 for(let i=0;i<34;i++)plant(17+i*2.34+r(),15.1+1.7*r(),0,1.26+.9*r(),1.54);
 flora.finish();
 for(const item of plants.children){
   const p=item.geometry.attributes.position;
   if(!item.castShadow){item.visible=false;continue}
   const c=item.geometry.attributes.color;
   for(let j=0;j<p.count;j++){
     const n=Math.round(p.getX(j)/40),[x,y,z,tree]=anchors[n];
     const dx=p.getX(j)-40*n,dy=p.getY(j),dz=p.getZ(j);
     const X=x+dx,Z=z+dz;
     const offset=bankHeight(X,Z)-y;
     const contact=tree?1-smooth(dy/.84):1;
     p.setXYZ(j,X,y+dy+offset*contact,Z);
     const light=tree ? .88 : .63;
     c.setXYZ(j,c.getX(j)*light,c.getY(j)*light,c.getZ(j)*light)
   }
 }
 g.add(plants);

 // Only the near edge of the burial ground fits on this tile. Uninscribed
 // low memorials give a sense of scale without assigning individual plots.
 const stone=[0xc4bfae,0xe5ded1,0xbab5a2,0xaaa99d].map(v=>M(v));
 const inset=M(0x626966), fill=M(0xa89976);
 for(const [x0,z0,count] of [[24,26.8,4],[28,30.1,5],[38,27.5,3],[55,29.7,5],[64,26.7,4],[77.5,28,5],[86,30.1,2]]){
   for(let i=0;i<count;i++){
     const x=x0+i*1.72+.16*r(),z=z0+.25*r();
     const y=bankHeight(x,z),stoneMat=stone[Math.floor(4*r())];
     b(stoneMat,x,y+.045,z,1.08,.22,2.14);
     b(r()>.46?fill:inset,x,y+.162,z,.85,.021,1.79);
     b(stoneMat,x,y+.206,z+.89,.96,.14,.32);
     if(r()>.25){
       const h=.32+.3*r();
       b(stoneMat,x,y+.25+h/2,z+.9,.68,h,.13);
       b(inset,x,y+.28+h/2,z+.825,.5,h*.52,.026);
     }
   }
 }
}
