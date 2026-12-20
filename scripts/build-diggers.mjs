// Package 12 registered 3D poses per character as a still, a frame atlas
// and a portable timed WebP. No mesh warps, crossfades or generated in-betweens.
import sharp from 'sharp'
import {mkdir} from 'node:fs/promises'
import {cast,sequence} from '../public/digger-cast.js'
const out='public/images/diggers/'
await mkdir(out,{recursive:true})
const size=320
for(const {id,poster} of cast){
 const src='design/mascots/'+(id==='pip'?'pip-clear':id+'-poses')+'.png'
 const {data,info:{width,height,channels}}=await sharp(src).raw().toBuffer({resolveWithObject:true})
 const cell=width/4
 if(!Number.isInteger(cell)||height!==cell*3||channels!==4)throw Error('Expected 4 × 3 RGBA sheet for '+id)
 // Reject matte noise and preserve fine antennae at rendering sizes.
 if(id==='nipper'){
   for(let j=3;j<data.length;j+=4)data[j]=Math.round(255*Math.min(1,Math.max(0,(data[j]-96)/140)))
 }
 const stem=out+id
 const raw={width,height,channels}
 const poses=[]
 for(let i=0;i<12;i++){
   const frame=sharp(data,{raw}).extract({left:(i%4)*cell,top:Math.floor(i/4)*cell,width:cell,height:cell})
   const rgba=await frame.resize(size,size).raw().toBuffer()
   poses.push(rgba)
   if(i===poster)await sharp(rgba,{raw:{width:size,height:size,channels}}).webp({quality:92}).toFile(stem+'.webp')
 }
 await sharp(data,{raw}).resize(size*4,size*3).webp({quality:88}).toFile(stem+'-frames.webp')
 const order=sequence(id),pageHeight=size
 const frames=Buffer.concat(order.map(([index])=>poses[index]))
 const options={width:size,height:size*order.length,channels,pageHeight}
 const file=await sharp(frames,{raw:options}).webp({quality:83,effort:4,loop:0,delay:order.map(([,duration])=>duration)}).toFile(stem+'-loop.webp')
 console.log(id,file.size)
}
