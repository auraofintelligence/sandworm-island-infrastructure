// A 12 m cut face. The surface is the first scanline (v=1 on a CanvasTexture).
const size=1024;
const horizons=[
 [0,79,56,39],[19,112,81,53],[44,157,116,71],[78,190,147,87],
 [137,222,183,116],[182,231,194,133],[218,206,161,96],[278,228,192,129],
 [338,214,172,107],[405,202,152,88],[459,220,178,112],[526,198,147,83],
 [596,185,132,72],[654,204,157,98],[718,169,119,68],[774,183,131,79],
 [846,151,103,63],[908,165,113,67],[1024,117,79,52]
];

// Interpolate across a periodic lattice. Extra rows allow the bedding to
// rise or dip past the edges without wrapping deep sand into the topsoil.
function field(random,cols,height){
 const stride=cols+1,grid=new Float32Array(stride*(Math.ceil((size+256)/height)+1));
 for(let i=0;i<grid.length;i+=stride){
   for(let j=0;j<cols;j++)grid[i+j]=2*random()-1;
   grid[i+cols]=grid[i]
 }
 const column=new Uint16Array(size),mix=new Float32Array(size);
 for(let x=0;x<size;x++){
   const u=x*cols/size,t=u-Math.floor(u);
   column[x]=u;mix[x]=t*t*(3-2*t)
 }
 return (x,y)=>{
   const v=(y+128)/height,row=v|0,f=v-row,t=mix[x],a=row*stride+column[x],b=a+stride;
   const top=grid[a]+t*(grid[a+1]-grid[a]),bottom=grid[b]+t*(grid[b+1]-grid[b]);
   return top+f*f*(3-2*f)*(bottom-top)
 }
}

// A few embedded stones with light catching their upper edges. Wrap each
// stone across the join as well as the finer grains of the surrounding bed.
function stones(data,random,patch){
 for(let n=0;n<4100;n++){
   const x=random()*size|0,y=random()*size|0;
   if(random()>.48+.42*patch(x,y)+(y<55?.2:0))continue;
   const r=1+5*random()**5,h=r*(.38+.45*random()),lean=(random()-.5)*.85;
   const shade=random()<.7?-23-41*random():20+35*random();
   const centre=(y*size+x)*4;
   const base=data.slice(centre,centre+3);
   for(let dy=-Math.ceil(h+r);dy<=h+r;dy++){
     if(y+dy<0||y+dy>=size)continue;
     for(let dx=-Math.ceil(r);dx<=r;dx++){
       const u=dx/r,v=(dy-lean*dx)/h,edge=1-u*u-v*v;
       if(edge<-.15)continue;
       const i=((y+dy)*size+((x+dx+size)%size))*4;
       const strength=Math.min(.82,(edge+.15)*1.7);
       const light=shade-19*v-8*u+12*(random()-.5);
       for(let c=0;c<3;c++){
         const stone=base[c]+light+(c-1)*10;
         data[i+c]+=strength*(stone-data[i+c])
       }
     }
   }
 }
}

export function sandTexture(T){
 let seed=15072;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=size;
 const ctx=canvas.getContext('2d'),image=ctx.createImageData(size,size),{data}=image;
 const swell=field(random,3,223),drift=field(random,8,98),patch=field(random,19,35);
 const beds=field(random,6,13),laminae=field(random,9,3.5);
 const fleck=field(random,89,9),grit=field(random,350,2.5);
 const colours=new Float32Array((size+1)*3);
 for(let z=0,j=1;z<=size;z++){
   if(z>horizons[j][0])j++;
   const a=horizons[j-1],b=horizons[j],f=(z-a[0])/(b[0]-a[0]);
   for(let c=1;c<=3;c++)colours[z*3+c-1]=a[c]+f*(b[c]-a[c])
 }
 for(let y=0,i=0;y<size;y++){
   const depth=Math.min(1,y/166);
   for(let x=0;x<size;x++,i+=4){
     const dune=swell(x,y),shift=drift(x,y),cloud=patch(x,y),speck=fleck(x,y);
     const level=y+(58*dune+26*shift)*depth+9*cloud+2*speck;
     const index=3*Math.max(0,Math.min(size,level|0));
     const bedding=11*beds(x,level)+laminae(x,level-16*shift)*(6+5*cloud);
     const grain=(random()+random()-1)*(32+9*cloud)+16*grit(x,y);
     const tint=9*shift-6*dune;
     const light=grain+bedding+11*speck+(19-7*depth)*cloud;
     data[i]=colours[index]+light;
     data[i+1]=colours[index+1]+light+.45*tint;
     data[i+2]=colours[index+2]+light+tint;
     data[i+3]=255
   }
 }
 stones(data,random,patch);
 ctx.putImageData(image,0,0);
 const texture=new T.CanvasTexture(canvas);
 texture.colorSpace=T.SRGBColorSpace;
 texture.wrapS=T.RepeatWrapping;
 texture.wrapT=T.ClampToEdgeWrapping;
 return texture
}
