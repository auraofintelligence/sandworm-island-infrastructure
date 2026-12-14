// All detail locations are visual approximations. No supplier connection drawing is assumed.
// Local axes: +Y up into the concave face, Z along the tunnel. Origin at the centre of the bore.
export function linerKit(T,d,p){
 const R=d.outer/2,r=d.inner/2,w=p.width/2,cache=new Map();
 function make(part,finished,detail){
   const key=[part.degrees,finished,detail].join('/');
   if(cache.has(key))return cache.get(key);
   const pos=[],colour=[],paint={};
   const vertex=(v,c)=>{pos.push(...v);colour.push(...(paint[c]??=new T.Color(c).toArray()))};
   const tri=(a,b,c,m)=>{vertex(a,m);vertex(b,m);vertex(c,m)};
   const quad=(a,b,c,e,m)=>{tri(a,b,c,m);tri(c,e,a,m)};
   const xyz=(u,y,z)=>[Math.sin(u/r)*y,-Math.cos(u/r)*y,z];
   const span=part.half*r,gap=Math.min(.004,span/100),h=span-gap,b=w-Math.min(.004,w*.03);
   const grey=0xf2f1eb,side=0xe4e1d8,seal=0x192327,liner=0x55626a;
   const N=detail?52:14;
   const band=(y1,z1,y2,z2,c)=>{
     for(let i=0;i<N;i++){
       const u=h*(2*i/N-1),v=u+2*h/N;
       quad(xyz(u,y1,z1),xyz(v,y1,z1),xyz(v,y2,z2),xyz(u,y2,z2),c)
     }
   };
   band(R,b,R,-b,side);
   const disc=(point,rad,depth,c)=>{
     const steps=detail?24:10;
     for(let i=0;i<steps;i++){
       const a=i*Math.PI*2/steps,t=a+Math.PI*2/steps;
       const ring=(a,f,z)=>point(Math.cos(a)*f*rad,Math.sin(a)*f*rad,z);
       quad(ring(a,1.3,0),ring(t,1.3,0),ring(t,1,0),ring(a,1,0),liner);
       quad(ring(a,1,0),ring(t,1,0),ring(t,.84,depth),ring(a,.84,depth),0x34414a);
       tri(ring(a,.84,depth),ring(t,.84,depth),point(0,0,depth),0x101c22)
     }
   };
   for(const s of [-1,1]){
     band(r,b*s,R,b*s,side);
     quad(xyz(h*s,r,-b),xyz(h*s,r,b),xyz(h*s,R,b),xyz(h*s,R,-b),grey);
     if(finished){
       const y=R-p.thickness*.22,k=Math.min(.018,p.thickness*.08);
       band(y-k,w*s,y+k,w*s,seal);
       band(y+k,w*s,y+k,b*s,seal);
       quad(xyz(span*s,y-k,-w),xyz(span*s,y+k,-w),xyz(span*s,y+k,w),xyz(span*s,y-k,w),seal);
     }
     for(const f of [-.74,0,.74]){
       const y=r+p.thickness*.4;
       disc((x,t,z)=>xyz(f*h+x,y+t,(b+.002+z)*s),Math.min(.027,p.thickness*.12),.001,liner)
     }
   }
   // Triangulate the curved intrados in narrow strips. Sockets and bolt pockets have
   // actual recessed walls so they remain legible from a low angle.
   const holes=[];
   if(b>.14&&h>.33){
     for(const [x,z] of [[0,0],[0,.49],[0,-.49],[-.27,0],[.27,0]]){
       const rad=Math.min((x||z) ? .026 : .045,b*.14,h*.12);
       const circle=Array.from({length:detail?24:10},(_,i)=>{
         const a=i*Math.PI*2/(detail?24:10);return [h*x+rad*Math.cos(a),b*z+rad*Math.sin(a)]
       });
       holes.push(circle)
     }
     for(const s of [-1,1])for(const j of [-1,1]){
       holes.push([[.65,.48],[.94,.39],[.94,.64],[.65,.55]].map(([x,z])=>[x*h*s,z*b*j]))
     }
   }
   const depth=Math.min(.055,p.thickness*.4);
   const cuts=Array.from({length:N+1},(_,i)=>h*(2*i/N-1)).filter(x=>!holes.some(P=>x>=Math.min(...P.map(v=>v[0]))-.003&&x<=Math.max(...P.map(v=>v[0]))+.003));
   for(let i=1;i<cuts.length;i++){
     const x=cuts[i-1],X=cuts[i],list=holes.filter(P=>P[0][0]>x&&P[0][0]<X);
     const paths=[[[x,-b],[X,-b],[X,b],[x,b]],...list].map(P=>P.map(([u,v])=>new T.Vector2(u,v)));
     const vertices=paths.flat().map(v=>xyz(v.x,r,v.y));
     for(const [a,b,c] of T.ShapeUtils.triangulateShape(paths[0],paths.slice(1)))tri(vertices[a],vertices[b],vertices[c],grey)
   }
   for(const P of holes){
     const cx=P.reduce((v,x)=>v+x[0],0)/P.length,cz=P.reduce((v,x)=>v+x[1],0)/P.length;
     const centre=xyz(cx,r+depth,cz);
     for(let i=0;i<P.length;i++){
       const [x,z]=P[i],[X,Z]=P[(i+1)%P.length];
       const a=xyz(x,r+depth,z),b=xyz(X,r+depth,Z);
       quad(xyz(x,r,z),xyz(X,r,Z),b,a,P.length===4?0x999991:liner);
       tri(centre,a,b,P.length===4?0x797f7d:0x0d171e)
     }
     if(P.length===4&&finished&&detail)disc((x,y,z)=>xyz(cx+x,r+depth-.002-z,cz+y),.021,.009,liner)
   }
   const geometry=new T.BufferGeometry();
   geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   geometry.setAttribute('color',new T.Float32BufferAttribute(colour,3));
   geometry.computeVertexNormals();cache.set(key,geometry);return geometry
 }
 return {make,material:(color=0xffffff)=>new T.MeshStandardMaterial({color,side:T.DoubleSide,vertexColors:true,roughness:.85})}
}
export function inspect(T,root,d,p,kit){
 const mat=kit.material(),inner=kit.material(0x98b5bc);
 const pieces=[],ghost=[];
 for(const [i,part] of p.parts.entries()){
   const piece=new T.Mesh(kit.make(part,true,true),mat);
   const back=new T.Mesh(piece.geometry,inner);
   for(const o of [piece,back]){o.castShadow=o.receiveShadow=true;root.add(o)}
   pieces.push(piece);ghost.push(back)
 }
 return (single,spread,type='B')=>{
   const pick=p.parts.findIndex(o=>o.type===type);
   p.parts.forEach(({angle},i)=>{
     const o=pieces[i],v=ghost[i],gap=spread*.85;
     o.visible=!single||i===pick;v.visible=!single;
     o.rotation.z=single?0:angle;
     o.position.set(single?0:Math.sin(angle)*gap,single?d.outer/2:-Math.cos(angle)*gap,0);
     v.rotation.z=angle+Math.PI/2;
     v.position.z=-p.width-.012-spread*.65
   })
 }
}
