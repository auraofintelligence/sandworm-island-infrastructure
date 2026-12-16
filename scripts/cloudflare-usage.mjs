// Read-only check. Uses the signed-in Wrangler CLI in memory. No tokens on disk or in output.
import {readdirSync,statSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
const account=process.argv[3]
if(!/^[a-f0-9]{32}$/.test(account||''))throw Error('Supply the Wrangler JS entry and account ID')
const path='/accounts/'+account
const env={...process.env,WRANGLER_SEND_METRICS:'false',WRANGLER_HIDE_BANNER:'true'}
let auth
try{
 auth=JSON.parse(execFileSync(process.execPath,[process.argv[2],'auth','token','--json'],{encoding:'utf8',stdio:['ignore','pipe','pipe'],env})).token
 if(!auth)throw Error()
}catch{
 console.error('The existing Wrangler session is unavailable.')
 process.exit(2)
}
async function request(s,query){
 try{
 const r=await fetch('https://api.cloudflare.com/client/v4'+s,{
  redirect:'error',signal:AbortSignal.timeout(16000),
  method:query?'POST':'GET',headers:{Authorization:'Bearer '+auth,'Content-Type':'application/json'},
  body:query?JSON.stringify({query}):undefined
 })
 const d=await r.json()
 if(!r.ok||d.errors?.length)return {status:r.status,reason:d.errors?.[0]?.message||'No results'}
 return d.result??d.data
 }catch{return {reason:'Cannot reach Cloudflare'}}
}
const utc=new Date().toISOString().slice(0,10)+'T00:00:00Z'
const now=new Date().toISOString().slice(0,19)+'Z'
const query=async fields=>{const ret=await request('/graphql','{viewer{accounts(filter:{accountTag:"'+account+'"}){'+fields+'}}}')
return ret.viewer?.accounts?.[0]??ret}

const report={utc:now,warningPercent:80,thresholds:[],unavailable:[],review:[]}
function metric(name,used,free){
 if(!Number.isFinite(used)){report.unavailable.push(name);return}
 report.thresholds.push({name,used,free,percent:Math.round(10000*used/free)/100,alert:used>=.8*free})
}
const config=JSON.parse(readFileSync('wrangler.jsonc','utf8'))
const root=config.assets.directory
// Upper bound including files excluded by .assetsignore.
const files=readdirSync(root,{recursive:true,withFileTypes:true}).filter(e=>e.isFile())
metric('Local static files (upper bound)',files.length,20000)
metric('Largest local file in bytes',files.reduce((n,e)=>Math.max(n,statSync(join(e.parentPath,e.name)).size),0),25*1024*1024)
if(config.main||config.assets.run_worker_first)report.review.push('Local site may invoke a Worker script')
const settings=await request(path+'/workers/scripts/sandworm-subterranean-systems/settings')
if(!settings.bindings)report.unavailable.push('Sandworm bindings')
else if(settings.bindings.length)report.review.push('Check new Sandworm binding types '+settings.bindings.map(b=>b.type).join(', '))
const db=await request(path+'/d1/database?per_page=100')
if(!Array.isArray(db))report.unavailable.push('D1 inventory')
else{
 metric('D1 databases',db.length,10)
 const sizes=[]
 for(const item of db){
   const size=Number.isFinite(item.file_size)?item.file_size:(await request(path+'/d1/database/'+item.uuid)).file_size
   if(Number.isFinite(size))sizes.push(size)
 }
 if(sizes.length===db.length){
   metric('D1 storage in bytes',sizes.reduce((a,b)=>a+b,0),5e9)
   metric('Largest D1 database in bytes',Math.max(0,...sizes),500e6)
 }else report.unavailable.push('D1 storage')
}
const yesterday=new Date(Date.parse(utc)-86400000).toISOString().slice(0,10)+'T00:00:00Z'
for(const [start,end] of [[utc,now],[yesterday,utc]]){
 const date=start.slice(0,10)+' UTC '
 const when='(limit:1,filter:{datetime_geq:"'+start+'",datetime_lt:"'+end+'"})'
 const result=await query('workersInvocationsAdaptive'+when+'{sum{requests}} d1AnalyticsAdaptiveGroups'+when+'{sum{rowsRead rowsWritten}}')
 const value=(data,key)=>Array.isArray(data)?(data.length?data[0]?.sum?.[key]:0):undefined
 metric(date+'Worker requests',value(result.workersInvocationsAdaptive,'requests'),100000)
 metric(date+'D1 rows read',value(result.d1AnalyticsAdaptiveGroups,'rowsRead'),5000000)
 metric(date+'D1 rows written',value(result.d1AnalyticsAdaptiveGroups,'rowsWritten'),100000)
 const kv=(await query('kvOperationsAdaptiveGroups'+when.replace('limit:1','limit:100')+'{dimensions{actionType} sum{requests}}')).kvOperationsAdaptiveGroups
 if(!kv)report.unavailable.push(date+'KV operations')
 else{
   const ops={read:0,write:0,delete:0,list:0}
   for(const row of kv){
     const key=String(row.dimensions.actionType).toLowerCase()
     if(Object.hasOwn(ops,key))ops[key]+=row.sum.requests
     else report.review.push('Check KV operation '+key)
   }
   for(const [key,count] of Object.entries(ops))metric(date+'KV '+key,count,key==='read'?100000:1000)
 }
}
console.log(JSON.stringify(report,null,1))
