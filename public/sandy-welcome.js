// Share the site map's motion setting and fall back to Sandy's still portrait.
{
 const sandy=document.getElementById('sandyWelcome')
 const button=document.getElementById('sandyMotion')
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const key='sandworm-diggers-paused'
 function preference(){
  try{return reduced.matches||localStorage.getItem(key)==='yes'}catch{return reduced.matches}
 }
 let paused=preference()
 function update(){
  sandy.src=paused?'images/diggers/sandy.webp':'images/diggers/sandy-loop.webp'
  button.textContent=paused?'Play Sandy':'Pause Sandy'
  button.hidden=false
 }
 button.onclick=()=>{
  paused=!paused
  try{if(paused)localStorage.setItem(key,'yes');else localStorage.removeItem(key)}catch{}
  update()
 }
 function sync(){paused=preference();update()}
 reduced.addEventListener('change',sync)
 window.addEventListener('storage',event=>{if(event.key===key)sync()})
 update()
}
