// The notes beside the concrete plant and the bus depot as they are today. Every
// number is counted from town-sites.js, so a moved part changes the words too.
import {sites,openGround} from './town-sites.js'

const {round}=Math
const count=n=>round(n).toLocaleString('en-AU'),tens=n=>count(round(n/10)*10)
const fact=(label,value)=>'<div>'+label+'<b>'+value+'</b></div>',list=items=>'<ul>'+items.map(i=>'<li>'+i+'</li>').join('')+'</ul>'
// The turning lift that launches the 4.5 m machine, rim to rim. A test checks it
// against launch-lift.js, so these notes never have to load the 3D lift.
export const liftAcross=34.3
const words={
 plant:{
  ask:'What is at the concrete plant today?',
  say:'A small concrete yard sits at the end of Industry Court. Turn it around, zoom in and play a day’s work.',
  see:s=>['<b>The silo</b> holds cement and stands about '+s.tower.top+' m tall. Its shadow gives the height.','<b>The hopper and belt</b> feed sand and gravel to the trucks.','<b>Three bays</b> hold yellow sand, washed sand and gravel, with more in heaps around the yard.','<b>Four concrete trucks</b> and two loaders were there on the day of the photo.','<b>The long shed</b> next door is on its own lot. Who runs it, and whether it is linked to the plant, is unknown.'],
  own:'This is a working yard. Any shared use would need the owner and the operator to agree, and room for concrete trucks to keep moving.'},
 bus:{
  ask:'What is at the bus depot today?',
  say:'The island’s buses park here, beside East Coast Road. Turn the yard around, zoom in and play a day.',
  see:()=>['<b>Five buses</b> stood in the middle of the yard on the day of the photo.','<b>The workshop</b> has a rusty iron roof and a newer end. More rooms join it at the back.','<b>Two old bus bodies</b> lie along the south fence, with a small shed on the other side.','<b>One gate</b> opens to East Coast Road, on the west side.'],
  own:'This is a working depot. Any shared use would need the owner and the operator to agree, and somewhere for the buses to park, wash and fuel up.'}
}
export function townNotes(key){
 const s=sites[key],w=words[key],g=openGround(key),across=round(g.circle.across),fits=g.circle.across>=liftAcross
 return '<h4 class="ynAsk">'+w.ask+'</h4><p>'+w.say+'</p>'+
  '<div class="ynFacts">'+fact('The lot',count(s.lotArea)+' m²')+fact('Open ground','about '+tens(g.open)+' m²')+fact('Widest clear circle',across+' m')+fact('Above the sea',round(g.low)+' to '+round(g.high)+' m')+'</div>'+
  '<h4>What can you see?</h4>'+list(w.see(s))+
  '<h4>Is there room to launch a tunnel?</h4><p>The turning lift for the 4.5 m machine is about '+round(liftAcross)+' m across. '+(fits?'It would fit in the middle of this yard, but only if the buses moved somewhere else.':'The widest clear circle here is '+across+' m, so it would not fit without moving something.')+' The flat site plan shows a smaller trial.</p>'+
  '<h4>How do we know?</h4><p>The ground is the state’s laser survey. Roofs, heaps, fences and vehicles are traced from the state’s 2022 aerial photo, where one pixel is 10 cm. Heights come from shadows in the same photo, so they could be a metre out. Things may have moved since.</p><p>The day’s work is our guess from places like it. We have not been inside.</p>'+
  '<h4>Whose is it?</h4><p>'+w.own+'</p><p class="ynFine">'+s.address+'. Lot lines are indicative. Aerial photo © State of Queensland, for non-commercial use, CC BY-NC. <a href="qsat-credits.txt">Full credits</a></p>'
}
