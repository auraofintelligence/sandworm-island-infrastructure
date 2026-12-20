// Render the same frame order as the site in one silent, staggered cast preview.
import sharp from 'sharp'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {cast,sequence} from '../public/digger-cast.js'
const width=1200,height=864
const file='design/mascots/natural-born-diggers.mp4'
const video=spawn('ffmpeg',['-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',width+'x'+height,'-r','20','-i','-','-an','-c:v','libx264','-threads','2','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',file],{stdio:['pipe','ignore','inherit']})
const exit=once(video,'close')
const stills=[],clips=[]
for(const [i,{name,id,species}] of cast.entries()){
 const left=400*(i%3),top=Math.floor(i/3)*420
 const asset='public/images/diggers/'+id+'-frames.webp'
 const frames=[]
 for(let j=0;j<12;j++){
   const input=await sharp(asset).extract({left:320*(j%4),top:320*Math.floor(j/4),width:320,height:320}).raw().toBuffer()
   frames.push({input,raw:{width:320,height:320,channels:4},left:left+40,top:top+16})
 }
 clips.push({frames,order:sequence(id),offset:i*775})
 for(const [label,font,colour,y] of [[name,'Arial Bold 32','#ffcf77',346],[species,'Arial 21','#a1e9df',390]]){
   const {data,info}=await sharp({text:{text:'<span foreground="'+colour+'">'+label+'</span>',font,rgba:true}}).png().toBuffer({resolveWithObject:true})
   stills.push({input:data,left:left+Math.floor((400-info.width)/2),top:top+y})
 }
}
const bg=await sharp({create:{width,height,channels:3,background:'#09282f'}}).composite(stills).removeAlpha().raw().toBuffer()
for(let i=0;i<240;i++){
 const draws=clips.map(({offset,frames,order})=>{
  let t=(i*50+6000-offset)%6000
  for(const [j,ms] of order){if(t<ms)return frames[j];t-=ms}
 })
 const data=await sharp(bg,{raw:{width,height,channels:3}}).composite(draws).removeAlpha().raw().toBuffer()
 if(!video.stdin.write(data))await once(video.stdin,'drain')
}
video.stdin.end()
if((await exit)[0])throw Error('Preview failed')
