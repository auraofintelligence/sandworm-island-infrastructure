import {readFileSync,writeFileSync} from 'node:fs'
import {files,packet} from '../public/permits.js'
const rows=files.flatMap(([file,level])=>JSON.parse(readFileSync(new URL('../public/'+file,import.meta.url),'utf8')).map(r=>({...r,level})))
const data=JSON.stringify(packet(rows),null,2)+'\n'
const dest=new URL('../audits/sandworm-legal-sources.json',import.meta.url)
if(process.argv.includes('--check')){
 if(readFileSync(dest,'utf8')!==data)throw Error('Refresh the review queue with node scripts/permit-review.mjs')
}else writeFileSync(dest,data)
console.log(rows.length+' sources for legal review')
