// Bush for 3D sites. Pass tree positions read from an aerial photo and a
// ground height. A third number on a position makes that tree bigger or smaller.
// The nearest trees are full gums. The rest are the same gum
// with fewer, larger leaf clusters, so a phone can still draw hundreds.
import {garden} from './station-trees.js'

const {abs,sin,round}=Math
export function plantBush(T,woods,spots,{near:reach,height,clip=[],detail=1,full=90,size=1,draw=true}={}){
 const order=spots.map(q=>[q,reach(q)]).sort((a,b)=>a[1]-b[1]).map(([q])=>q)
 // Phones draw every second tree beyond the clearing, without its shadow.
 const near=draw?order.slice(0,round(full*detail)):[],rest=order.slice(near.length).filter((_,i)=>detail>=1||i%2)
 const vary=(q,i)=>abs(sin(q[0]*12.9+q[1]*78.2+i))
 const dress=m=>{m.clippingPlanes=clip;return m}
 function plantRow(geometry,material,list,scale,shadow=true){
  const m=new T.InstancedMesh(geometry,material,list.length),o=new T.Object3D()
  list.forEach((q,i)=>{o.position.set(q[0],height(...q),q[1]);o.rotation.y=vary(q,1)*6.28;o.scale.setScalar(scale(q)*size*(q[2]||1));o.updateMatrix();m.setMatrixAt(i,o.matrix)})
  m.castShadow=shadow;m.receiveShadow=true;m.frustumCulled=false;woods.add(m);return m
 }
 // Far trees borrow the near trees' leaf colours, so no ring shows between them.
 const mean=g=>{const {array,count,itemSize}=g.attributes.color,s=[0,0,0];for(let i=0;i<count;i++)for(let d=0;d<3;d++)s[d]+=array[i*itemSize+d]/count;return s},hues=[]
 if(near.length)for(let k=0;k<3;k++){
  const group=new T.Group(),g=garden(T,group,4183+k*31);g.gum(0,0,10,k+2);g.finish()
  const list=near.filter((_,i)=>i%3===k);hues.push(mean(group.children.find(m=>m.name.startsWith('Gum leaves')).geometry))
  for(const m of group.children){dress(m.material);const row=plantRow(m.geometry,m.material,list,q=>.95+.55*vary(q,3),m.castShadow);row.name='Gum trees'}
 }
 // Further out, the same gum with fewer, larger leaf clusters.
 if(rest.length&&draw){
  const group=new T.Group(),g=garden(T,group,4183);g.gum(0,0,10,2);g.finish()
  const leaves=group.children.find(m=>m.name.startsWith('Gum leaves')),{position:P,color:C,normal:N,uv:U}=leaves.geometry.attributes
  const every=detail<1?9:6,out={p:[],c:[],n:[],u:[],i:[]}
  for(let k=0,n=0;k+4<P.count;k+=5*every,n++){
   const mid=[0,1,2,3].reduce((v,j)=>v.map((x,d)=>x+P.array[(k+j)*3+d]/4),[0,0,0]),grow=detail<1?2.5:2.1
   for(let j=0;j<5;j++){
    out.p.push(...[0,1,2].map(d=>mid[d]+(P.array[(k+j)*3+d]-mid[d])*grow));out.c.push(...[0,1,2].map(d=>C.array[(k+j)*3+d]))
    out.n.push(...[0,1,2].map(d=>N.array[(k+j)*3+d]));out.u.push(U.array[(k+j)*2],U.array[(k+j)*2+1])
   }
   for(let j=0;j<4;j++)out.i.push(n*5+j,n*5+(j+1)%4,n*5+4,n*5+(j+1)%4,n*5+j,n*5+4)
  }
  const light=new T.BufferGeometry()
  for(const [name,list,w] of [['position',out.p,3],['color',out.c,3],['normal',out.n,3],['uv',out.u,2]])light.setAttribute(name,new T.Float32BufferAttribute(list,w))
  light.setIndex(out.i);dress(leaves.material)
  const scale=q=>(detail<1?1.05:.85)+.5*vary(q,3),m=plantRow(light,leaves.material,rest,scale,detail>=1),c=new T.Color()
  const own=mean(leaves.geometry)
  rest.forEach((q,i)=>{const h=hues[i%3]||own,k=.8+.16*vary(q,5);m.setColorAt(i,c.setRGB(...h.map((v,d)=>v/own[d]*k)))});m.name='Bush'
  const trunk=new T.CylinderGeometry(.1,.2,7,5,1,true);trunk.translate(0,3.4,0)
  plantRow(trunk,dress(new T.MeshStandardMaterial({color:0xb9ad97,roughness:.9})),rest,scale,detail>=1).name='Trunks'
 }
 return {near,rest}
}
