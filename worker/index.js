// The site is static files. This small worker only counts votes for the station
// ideas, in one Durable Object. A voter is a random number made by their browser.
import {DurableObject} from 'cloudflare:workers'

const ideas=38,known=v=>/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v||'')
export class StationVotes extends DurableObject{
 constructor(ctx,env){super(ctx,env);this.sql=ctx.storage.sql;this.sql.exec('CREATE TABLE IF NOT EXISTS votes(voter TEXT,idea INTEGER,PRIMARY KEY(voter,idea)) WITHOUT ROWID')}
 tally(voter){
  const counts={};for(const r of this.sql.exec('SELECT idea,COUNT(*) AS n FROM votes GROUP BY idea'))counts[r.idea]=r.n
  return {counts,mine:[...this.sql.exec('SELECT idea FROM votes WHERE voter=?',voter)].map(r=>r.idea)}
 }
 vote(voter,idea,on){
  if(on)this.sql.exec('INSERT OR IGNORE INTO votes VALUES(?,?)',voter,idea);else this.sql.exec('DELETE FROM votes WHERE voter=? AND idea=?',voter,idea)
  return this.tally(voter)
 }
}
const reply=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'no-store'}})
export default {async fetch(request,env){
 const url=new URL(request.url);if(url.pathname!=='/api/station-votes')return env.ASSETS.fetch(request)
 const box=env.VOTES.get(env.VOTES.idFromName('stations'))
 if(request.method==='GET'){const voter=url.searchParams.get('voter');return reply(await box.tally(known(voter)?voter:''))}
 if(request.method!=='POST')return reply({error:'Not allowed'},405)
 const text=await request.text();let v;try{v=text.length<300?JSON.parse(text):null}catch{}
 if(!v||!known(v.voter)||!Number.isInteger(v.idea)||v.idea<1||v.idea>ideas||typeof v.on!=='boolean')return reply({error:'Not a vote'},400)
 return reply(await box.vote(v.voter,v.idea,v.on))
}}
