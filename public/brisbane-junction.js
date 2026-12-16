// Contact paths in diagram coordinates. The upper lane in plan represents
// the left wall in section. No central rail or shared guide is drawn.
const routes={
  diverge:['Branch out','The left pod takes the outer branch. The gold pod keeps its own wall.'],
  merge:['Merge in','The branch pod goes first. The other arrival waits on the straight approach.'],
  through:['Go straight','The three guides line up with the main route. The outer branch stays empty.']
}
const stages=['Check clear','Move guides','Lock','Pass','Release']
const stops=[0,.15,.28,.55,1]
const start=252,end=540,run=end-start,high=134,drop=90
function smooth(t){
  const u=Math.max(0,Math.min(1,t))
  return u*u*(3-2*u)
}

// All three movable guides share a single setting. The diagram traces
// required wheel paths, not the construction of a flexible rail.
export function junctionFrame(route,time){
  if(!Object.hasOwn(routes,route)||!Number.isFinite(time)||time<0||time>1)
    throw RangeError('Check route and junction time')
  const reverse=route==='merge',branch=route!=='through'
  const step=time<.06?0:time<.24?1:time<.32?2:time<.82?3:4
  const locked=step===2||step===3
  const set=smooth((time-.06)/.18)
  const setting=branch?set:1-set
  const distance=smooth((time-.32)/.5)
  const x=reverse?720-640*distance:80+640*distance
  const u=Math.max(0,Math.min(1,(x-start)/run))
  const y=high-(branch?drop*smooth(u):0)
  const angle=branch?Math.atan(-drop*6*u*(1-u)/run)*180/Math.PI:0
  const active={x,y,angle,reverse}
  const opposite={x:800-x,y:288,angle:0,reverse:!reverse}
  const waiting=reverse?{x:720,y:high,angle:0,reverse:true}:null
  // More than the plan symbol's half-diagonal, so the whole symbol clears
  // each end before the linkage is shown unlocked.
  const occupied=x>=start-48&&x<=end+48
  return {route,time,step,locked,setting,occupied,active,opposite,waiting}
}

function svg(label,viewBox,content){
  return '<svg role="img" aria-label="'+label+'" viewBox="'+viewBox+'" xmlns="http://www.w3.org/2000/svg">'+content+'</svg>'
}

// The cubic has linear x and a smoothstep offset. The same expression
// drives the contact symbol above and each of the three unfolded views.
function tongue(setting){
  const target=high-drop*setting
  return 'M'+start+' '+high+'C'+(start+run/3)+' '+high+' '+(end-run/3)+' '+target+' '+end+' '+target
}
function guides(){
  return '<path class="bj-fixed" d="M30 134H252M540 134H770M540 44H770"/>'+
    '<path class="bj-tongue"/>'+
    '<g class="bj-terminals"><circle cx="252" cy="134" r="6"/><circle cx="540" cy="134" r="6"/><circle cx="540" cy="44" r="6"/></g>'
}

function cab(id,opposite=false){
  // Origin is the wall contact. The body extends into its own half of the
  // bore. The gold vehicle is reflected to follow the opposite outside wall.
  return '<g id="bj-'+id+'" class="'+(opposite?'bj-gold':'bj-mint')+'">'+
    '<rect x="-12" y="-2" width="24" height="10" rx="3" fill="#fffbe6"/><g transform="translate(0 3)">'+
    '<path d="M-24 4H20Q29 5 36 18Q29 31 20 32H-24Q-34 31-34 18Q-34 5-24 4Z" fill="currentColor" stroke="#09272c" stroke-width="2"/>'+
    '<path d="M-20 9H8V27H-20Q-28 27-28 18Q-28 9-20 9M12 9H18Q25 9 29 18Q25 27 18 27H12Z" fill="#143846"/>'+
    '<path d="M-9 13L-3 18L-9 23" stroke="currentColor" fill="none" stroke-width="3"/></g></g>'
}

function plan(){
  return svg('Overhead view of a widened junction. Only the left wall branches. Gold uses the opposite wall.','0 0 800 322',
    '<path class="bj-chamber" d="M14 108H204C302 108 350 16 516 16H785V306H14Z"/>'+
    '<path class="bj-liner" d="M14 108H204C302 108 350 16 516 16H785M14 306H785"/>'+
    '<path class="bj-far" d="M30 288H770"/>'+guides()+
    '<g text-anchor="end"><text x="765" y="108">Branch</text><text x="765" y="200">Main</text>'+
    '<text x="765" y="238" class="bj-gold">Opposite wall</text></g>'+
    '<g id="bj-hold"><text x="640" y="171" text-anchor="end">Wait</text><path d="M655 127V173" stroke="#ffb792" stroke-width="4"/>'+
    cab('waiting')+'</g>'+cab('active')+cab('opposite',true))
}

function section(){
  const pod='<path d="M-11-79Q-11-86-22-83A86 86 0 0 0-22 83Q-11 86-11 79Z" fill="currentColor"/>'+
    '<path d="M-22-67A71 71 0 0 0-22 67Z" fill="#103643"/>'+
    '<path d="M-54-31Q-54-42-44-42H-37V33H-46Q-54 33-54 25Z" fill="#3c5960"/>'+
    '<circle cx="-40" cy="-25" r="9" fill="#d3ede2"/>'+
    '<path d="M-48 8Q-49-14-41-14Q-33-14-33 5L-26 6V28H-33V16H-47Z" fill="#d3ede2"/>'+
    '<path d="M-36-69V-95M-80 0H-101M-36 69V95" stroke="currentColor" stroke-width="11"/>'+
    '<g stroke="#06282d" stroke-width="2.5" fill="#fff9e6"><circle cx="-36" cy="-87" r="8"/>'+
    '<circle cx="-94" cy="0" r="8"/><circle cx="-36" cy="87" r="8"/></g>'
  return svg('End view of mirrored D-shaped cabins with contacts above, against each outside wall and below. Nothing in the centre gap.','0 0 266 230',
    '<g transform="translate(133 115)"><circle r="105" fill="#071f25" stroke="#5b7c80" stroke-width="12"/>'+
    '<g class="bj-mint">'+pod+'</g><g class="bj-gold" transform="scale(-1 1)">'+pod+'</g></g>')
}

function unfolded(){
  return svg('The three left-side guide paths laid out separately. They change route together and stay fixed while a pod passes.','0 0 560 244',
    ['Top','Side','Bottom'].map((label,i)=>
      '<text x="0" y="'+(50+80*i)+'">'+label+'</text>'+
      '<g transform="translate(87 '+(5+80*i)+') scale(.61 .4)">'+guides()+
        '<ellipse class="bj-contact" rx="12" ry="18"/></g>'
    ).join(''))
}

export function renderJunction(host){
  host.innerHTML='<div class="bj-shell"><h2>How do three guides take one turn?</h2>'+
    '<p>This paired example shows a pod on each wall. In a wider chamber, the top, side and bottom guides on the left move together. The space between the pods stays open.</p>'+
    '<div class="bj-controls" role="group" aria-label="Junction route">'+Object.entries(routes).map(([key,[name]])=>
      '<button type="button" data-route="'+key+'">'+name+'</button>').join('')+'</div>'+
    '<div class="bj-window"><div class="bj-plan"><div class="bj-heading"><b>From above</b><span id="bj-state"></span></div>'+
    plan()+'</div><div class="bj-bottom"><div class="bj-section"><b>Paired section</b>'+section()+'</div>'+
    '<div class="bj-guides"><b>Left side · guides unfolded</b>'+unfolded()+'</div></div>'+
    '<div class="bj-timeline"><button id="bj-play" type="button">Replay</button>'+
    '<input id="bj-time" type="range" min="0" max="1000" step="1" aria-label="Movement through the junction"></div>'+
    '<div class="bj-stages" role="group" aria-label="Inspect one stage">'+stages.map(label=>
      '<button type="button">'+label+'</button>').join('')+'</div>'+
    '<p id="bj-caption" role="status"></p></div>'+
    '<details><summary>What would need proving?</summary>'+
    '<p>The three moving guide ends would need a common drive and a check at each end that it has seated and locked. In the merge example, the main approach waits until the branch pod clears. The gold pod stays on an independent path.</p>'+
    '<p>The lines trace the proposed contact paths. The drawings exaggerate clearances and show no dimensions. The linkage, wheel loads, full body sweep, braking distances and behaviour after a failed lock still need testing.</p></details></div>'
  const $=id=>host.querySelector('#bj-'+id)
  const buttons=[...host.querySelectorAll('[data-route]')]
  const steps=[...host.querySelectorAll('.bj-stages button')]
  const rails=[...host.querySelectorAll('.bj-tongue')]
  const contacts=[...host.querySelectorAll('.bj-contact')]
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
  const clock=$('time'),play=$('play')
  let route='diverge',position=.55,frame=null,preview=true
  function point(id,pod){
    $(id).setAttribute('transform','translate('+pod.x+' '+pod.y+') rotate('+pod.angle+') scale('+
      (pod.reverse?-1:1)+' '+(id==='opposite'?-1:1)+')')
  }
  function paint(time){
    const row=junctionFrame(route,time)
    position=time
    clock.value=Math.round(position*1000)
    const state=row.locked?'Locked · '+(row.occupied?'occupied':'clear'):row.step===1?'Moving · clear':'Unlocked · clear'
    if($('state').textContent!==state)$('state').textContent=state
    $('state').classList.toggle('bj-locked',row.locked)
    clock.setAttribute('aria-valuetext',stages[row.step]+', '+state)
    for(const rail of rails)rail.setAttribute('d',tongue(row.setting))
    for(const contact of contacts){
      contact.setAttribute('cx',row.active.x)
      contact.setAttribute('cy',row.active.y)
    }
    point('active',row.active)
    point('opposite',row.opposite)
    $('hold').style.display=row.waiting?'':'none'
    if(row.waiting)point('waiting',row.waiting)
    steps.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===row.step)))
    const caption=[
      'The pod waits outside the switch. The moving section must be empty.',
      'All three guide ends move to the same route while the pod waits.',
      'All three contacts line up. The model holds the guides in position before entry.',
      routes[route][1],
      'The whole pod is clear. The three guides can now unlock for the next movement.'
    ][row.step]
    if($('caption').textContent!==caption)$('caption').textContent=caption
  }
  function pause(){
    if(frame!==null)cancelAnimationFrame(frame)
    frame=null
    play.textContent=position===0?'Play':position===1||preview?'Replay':'Resume'
  }
  function seek(t){
    preview=false
    paint(t)
    pause()
  }
  function run(){
    const start=performance.now(),from=preview||position===1?0:position
    preview=false
    play.textContent='Pause'
    paint(from)
    function tick(now){
      if(!host.isConnected)return pause()
      paint(Math.min(1,from+Math.max(0,now-start)/11500))
      if(position===1)return pause()
      frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
  }
  function select(next,animate){
    route=next
    preview=true
    pause()
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.route===route)))
    if(animate&&!reduced.matches)run()
    else paint(.55)
  }
  for(const b of buttons)b.onclick=()=>select(b.dataset.route,true)
  steps.forEach((button,i)=>button.onclick=()=>seek(stops[i]))
  clock.oninput=()=>seek(clock.valueAsNumber/1000)
  play.onclick=()=>frame===null?run():pause()
  select(route,false)
}
