// Votes for the station ideas. Each browser gets a random number, so it can vote once
// for each idea and change its mind. Nothing else about the visitor is kept.
const at='/api/station-votes',said=document.getElementById('siSaid'),grid=document.querySelector('.siGrid'),sort=document.getElementById('siSort')
let voter;try{voter=localStorage.getItem('sandworm-voter')||crypto.randomUUID();localStorage.setItem('sandworm-voter',voter)}catch{voter=crypto.randomUUID()}
let counts={},mine=new Set()
function show(){
 for(const b of grid.querySelectorAll('[data-idea]')){const n=counts[b.dataset.idea]||0,on=mine.has(+b.dataset.idea);b.setAttribute('aria-pressed',on);b.textContent=(on?'Voted':'Vote')+(n?' · '+n:'')}
 const rows=[...grid.children],id=e=>+e.id.slice(5),most=sort.getAttribute('aria-pressed')==='true'
 rows.sort((a,b)=>(most?(counts[id(b)]||0)-(counts[id(a)]||0):0)||id(a)-id(b));grid.append(...rows)
}
async function ask(options){
 try{const r=await fetch(at+'?voter='+voter,options);if(!r.ok)throw Error(r.status);const now=await r.json();counts=now.counts;mine=new Set(now.mine);said.textContent='';show()}
 catch{said.textContent='Voting is not working right now. Please try again later.'}
}
grid.onclick=e=>{const b=e.target.closest('[data-idea]');if(b)ask({method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({voter,idea:+b.dataset.idea,on:b.getAttribute('aria-pressed')!=='true'})})}
sort.onclick=()=>{sort.setAttribute('aria-pressed',sort.getAttribute('aria-pressed')!=='true');show()}
ask()
