// Ground heights for the whole island, and the sums that find flat ground.
// No page code here, so tests and other maps can use it. Plan metres match
// local() in tunnel-plan.js. docs/island-heights.md says how the file was made.
//
// island-heights.bin is gzip. It holds one byte for each 10 m square (the step
// from its neighbours, 0.2 m at a time), then one byte for each 20 m square
// saying what kind of land it is. Ground under 0.8 m floods on a big tide, so
// the file holds it as sea.
export const grid={x:-700,z:-12600,cell:10,cols:1500,rows:3940,step:.2};
export const coarse={cell:20,cols:750,rows:1970};
export const kinds=['Town, road or other lot','Freehold','State land','Reserve','Leased land','National park'];
const PARK=8,WET=16,WATER=32;
// Ground counts as flat when levelling the whole yard means shifting less than
// this depth of sand, averaged across it.
export const flatDepth=1;

export async function loadHeights(file='island-heights.bin'){
 const reply=await fetch(file);
 if(!reply.ok)throw Error('Heights did not load');
 let bytes=new Uint8Array(await reply.arrayBuffer());
 // Some hosts unpack .gz on the way. Check before unpacking it here.
 if(bytes[0]===31&&bytes[1]===139){
   const open=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
   bytes=new Uint8Array(await new Response(open).arrayBuffer())
 }
 return readHeights(bytes)
}

export function readHeights(bytes){
 const {cols,rows}=grid,n=cols*rows;
 if(bytes.length!==n+coarse.cols*coarse.rows)throw Error('Unexpected heights file');
 const h=new Uint16Array(n);
 for(let r=0,i=0;r<rows;r++)for(let c=0;c<cols;c++,i++){
   const v=bytes[i],step=v&1?-(v+1>>1):v>>1;
   h[i]=step+(r?c?h[i-1]+h[i-cols]-h[i-cols-1]:h[i-cols]:c?h[i-1]:0)
 }
 return ground(h,bytes.slice(n))
}

function ground(h,land){
 const {x,z,cell,cols,rows,step}=grid;
 const clamp=(n,max)=>n<0?0:n>max?max:n;
 const at=(c,r)=>h[clamp(r,rows-1)*cols+clamp(c,cols-1)]*step;
 const covers=(px,pz)=>px>=x&&pz>=z&&px<x+cols*cell&&pz<z+rows*cell;
 function height(px,pz){
   const u=(px-x)/cell-.5,v=(pz-z)/cell-.5,c=Math.floor(u),r=Math.floor(v),a=u-c,b=v-r;
   return (at(c,r)*(1-a)+at(c+1,r)*a)*(1-b)+(at(c,r+1)*(1-a)+at(c+1,r+1)*a)*b
 }
 // Rise across 40 m, as a percentage.
 function slope(px,pz){
   return 100*Math.hypot(height(px+20,pz)-height(px-20,pz),height(px,pz+20)-height(px,pz-20))/40
 }
 const landAt=(px,pz)=>covers(px,pz)?land[Math.floor((pz-z)/20)*coarse.cols+Math.floor((px-x)/20)]:0;
 function about(px,pz){
   const v=landAt(px,pz);
   return {kind:kinds[v&7]||kinds[0],park:!!(v&PARK),wet:!!(v&WET),water:!!(v&WATER),sea:height(px,pz)<.8}
 }
 // One square yard, measured from every 10 m square inside it. dig is the sand
 // cut from the high side to fill the low side.
 function pad(px,pz,size){
   const n=Math.max(1,Math.round(size/cell)),c0=Math.round((px-x)/cell-n/2),r0=Math.round((pz-z)/cell-n/2);
   let sum=0,low=Infinity,high=-Infinity,dig=0;
   for(let r=r0;r<r0+n;r++)for(let c=c0;c<c0+n;c++){const v=at(c,r);sum+=v;if(v<low)low=v;if(v>high)high=v}
   const level=sum/n/n,count={park:0,wet:0,water:0,town:0,sea:0},owners={};
   for(let r=r0;r<r0+n;r++)for(let c=c0;c<c0+n;c++){
     const v=at(c,r);if(v>level)dig+=(v-level)*cell*cell;
     const a=about(x+(c+.5)*cell,z+(r+.5)*cell);
     if(a.sea)count.sea++;else if(a.water)count.water++;else if(a.wet)count.wet++;else if(a.park)count.park++;else if(a.kind===kinds[0])count.town++;
     owners[a.kind]=(owners[a.kind]||0)+1
   }
   const share=Object.fromEntries(Object.entries(count).map(([k,v])=>[k,v/n/n]));
   const kind=Object.entries(owners).sort((a,b)=>b[1]-a[1])[0][0];
   return {x:x+(c0+n/2)*cell,z:z+(r0+n/2)*cell,size:n*cell,level,low,high,falls:high-low,dig,depth:dig/(n*cell)**2,share,kind,
     clear:!Object.values(count).some(Boolean)}
 }
 // Every place a yard this size could go, on 20 m squares. Running totals make
 // each one four lookups, so the slider can redraw as it moves.
 let sums;
 function totals(){
   if(sums)return sums;
   const {cols:w,rows:t}=coarse,one=new Float64Array((w+1)*(t+1)),two=new Float64Array(one.length),no=new Uint32Array(one.length),all=new Uint32Array(one.length);
   for(let r=0;r<t;r++){
     let a=0,b=0,k=0,m=0;
     for(let c=0;c<w;c++){
       const i=2*r*cols+2*c,v=(h[i]+h[i+1]+h[i+cols]+h[i+cols+1])*step/4,l=land[r*w+c],j=(r+1)*(w+1)+c+1;
       const dry=v>=1.2&&!(l&WATER);
       a+=v;b+=v*v;k+=dry&&!(l&(PARK|WET))&&l&7?0:1;m+=dry?0:1;
       one[j]=one[j-w-1]+a;two[j]=two[j-w-1]+b;no[j]=no[j-w-1]+k;all[j]=all[j-w-1]+m
     }
   }
   return sums={one,two,no,all}
 }
 function flat(size,{clear=true,limit=12,most=flatDepth}={}){
   const {cols:w,rows:t}=coarse,n=Math.max(2,Math.round(size/20)),{one,two,no,all}=totals(),bar=clear?no:all;
   const box=(s,r,c)=>s[(r+n)*(w+1)+c+n]-s[r*(w+1)+c+n]-s[(r+n)*(w+1)+c]+s[r*(w+1)+c];
   const R=t-n+1,C=w-n+1,depth=new Float32Array(R*C).fill(99),marks=new Int32Array((w+1)*(t+1));
   for(let r=0;r<R;r++)for(let c=0;c<C;c++){
     if(box(bar,r,c))continue;
     const mean=box(one,r,c)/n/n,spread=Math.sqrt(Math.max(0,box(two,r,c)/n/n-mean*mean));
     // For evenly spread levels the cut is 0.433 of the spread. pad() has the exact sum.
     const d=depth[r*C+c]=.433*spread;
     if(d<=most){marks[r*(w+1)+c]++;marks[(r+n)*(w+1)+c+n]++;marks[r*(w+1)+c+n]--;marks[(r+n)*(w+1)+c]--}
   }
   const cover=new Uint8Array(w*t);let area=0;
   for(let r=0;r<=t;r++)for(let c=0,run=0;c<=w;c++){
     const i=r*(w+1)+c;run+=marks[i];marks[i]=run+(r?marks[i-w-1]:0);
     if(r<t&&c<w&&marks[i]>0){cover[r*w+c]=1;area+=.04}
   }
   const spots=[];
   while(spots.length<limit){
     let best=most,k=-1;
     for(let i=0;i<depth.length;i++)if(depth[i]<best){best=depth[i];k=i}
     if(k<0)break;
     const r=Math.floor(k/C),c=k%C;
     spots.push(pad(x+(c+n/2)*20,z+(r+n/2)*20,n*20));
     // The next one must not overlap it.
     for(let i=Math.max(0,r-n);i<Math.min(R,r+n);i++)depth.fill(99,i*C+Math.max(0,c-n),i*C+Math.min(C,c+n))
   }
   return {size:n*20,cover,area,spots:spots.sort((a,b)=>a.dig-b.dig)}
 }
 return {h,land,height,slope,about,pad,flat,covers}
}

// One sandy colour from dark (low) to pale (high), lit from the north-west.
// It is one hue on purpose, so the flat ground can be the only green.
const ramp=[[0,'#33302f'],[5,'#4b3f35'],[20,'#6e5540'],[50,'#a07a4d'],[100,'#d3a767'],[160,'#f2d7a0'],[220,'#fff6e2']];
export const rampStops=ramp;
export const flatColour='#3fe0c5';
export function heightPicture({h},out){
 const {cols,rows,step,cell}=grid,rgb=ramp.map(([m,c])=>[m,...[1,3,5].map(i=>parseInt(c.slice(i,i+2),16))]);
 const table=new Uint8Array(1200*3);
 for(let i=0;i<1200;i++){
   const m=Math.min(219.9,i*step),k=rgb.findIndex(s=>s[0]>m),a=rgb[k-1],b=rgb[k],f=(m-a[0])/(b[0]-a[0]);
   for(let j=0;j<3;j++)table[i*3+j]=a[j+1]+(b[j+1]-a[j+1])*f
 }
 for(let r=0,i=0;r<rows;r++)for(let c=0;c<cols;c++,i++){
   if(!h[i]){out[i*4+3]=0;continue}
   const e=c?c<cols-1?h[i+1]-h[i-1]:0:0,s=r?r<rows-1?h[i+cols]-h[i-cols]:0:0;
   const dx=e*step/(2*cell)*1.6,dz=s*step/(2*cell)*1.6;
   const light=.42+.82*Math.max(0,(.5*dx+.707+.5*dz)/Math.sqrt(1+dx*dx+dz*dz)),k=Math.min(1199,h[i])*3;
   out[i*4]=Math.min(255,table[k]*light);out[i*4+1]=Math.min(255,table[k+1]*light);out[i*4+2]=Math.min(255,table[k+2]*light);out[i*4+3]=255
 }
 return out
}
