import {concept,encode,decode,fileLimit,maxHandles,maxLineRows} from './tunnel-concept.js?v=amity1';

// Keep metadata together and transpose coordinate bytes. Neighbouring points
// share high bits. No rounding, station renumbering or network storage.
async function streamBytes(stream){
 const reader=stream.getReader(),chunks=[];
 let total=0;
 for(;;){
   const {done,value}=await reader.read();
   if(done)break;
   total+=value.length;
   if(total>fileLimit){await reader.cancel();throw Error('Oversize route')}
   chunks.push(value)
 }
 return new Uint8Array(await new Blob(chunks).arrayBuffer())
}
function transform(bytes,codec){
 return streamBytes(new Blob([bytes]).stream().pipeThrough(new codec('deflate')))
}
export async function shareHash(project){
 const {title,active,view,dig,lines}=concept(project);
 if(!globalThis.CompressionStream||!globalThis.DecompressionStream)return 'route='+encode(project);
 const rows=lines.map(l=>[l.name,l.colour,l.loop,l.points.map(p=>[p.depth,p.name,...(p.levelSet?['msl']:[])]),...(l.amity?[l.amity]:[])]);
 const meta=new TextEncoder().encode(JSON.stringify([title,active,view,dig,rows])+'\n');
 const points=lines.flatMap(l=>l.points),n=points.length,buf=new Uint8Array(meta.length+n*16);
 buf.set(meta);
 const pair=new DataView(new ArrayBuffer(16));
 points.forEach(({lon,lat},i)=>{
   pair.setFloat64(0,lon);pair.setFloat64(8,lat);
   for(let j=0;j<16;j++)buf[meta.length+j*n+i]=pair.getUint8(j)
 });
 const packed=await transform(buf,CompressionStream);
 let raw='';for(const b of packed)raw+=String.fromCharCode(b);
 return 'z='+btoa(raw).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}
export async function readHash(hash,store){
 if(hash.startsWith('route='))return decode(hash.slice(6));
 if(/^local=[a-f0-9]{16}$/.test(hash))return concept(JSON.parse(store.getItem('sandworm.snapshot.'+hash.slice(6))));
 if(!hash.startsWith('z='))return;
 if(hash.length>fileLimit)throw Error();
 const bytes=Uint8Array.from(atob(hash.slice(2).replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
 const data=await transform(bytes,DecompressionStream),start=data.indexOf(10)+1,n=(data.length-start)/16;
 if(!start||!Number.isInteger(n)||n>maxHandles)throw Error();
 const [title,active,view,dig,rows]=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data.subarray(0,start-1)));
 if(!Array.isArray(rows)||rows.length>maxLineRows)throw Error();
 const pair=new DataView(new ArrayBuffer(16));
 let i=0;
 const lines=rows.map(([name,colour,loop,list,amity])=>({name,colour,loop,amity,points:list.map(([depth,name,tag])=>{
   if(i>=n)throw Error();
   for(let j=0;j<16;j++)pair.setUint8(j,data[start+j*n+i]);
   i++;return {lon:pair.getFloat64(0),lat:pair.getFloat64(8),depth,name,...(tag==='msl'?{levelSet:true}:{})}
 })}));
 if(i!==n)throw Error();
 return concept({version:2,title,active,view,dig,lines})
}
