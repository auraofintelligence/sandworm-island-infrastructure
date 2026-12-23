import {straddieStart,islandLabels} from './straddie-start.js?v=13';
import {refreshDraft} from './mallon-route.js?v=lot2';
import {concept,loadDraft,maxLines,maxHandles,lineCount} from './tunnel-concept.js?v=amity1';

// A dedicated autosave keeps the former standalone Studio draft recoverable.
export const islandKey='sandworm.straddie.v11';
export function islandDraft(storage){
 const saved=storage.getItem(islandKey);
 if(saved)return refreshDraft(islandLabels(concept(JSON.parse(saved))));
 const prior=loadDraft(storage);
 return prior?.title===straddieStart().title||prior?.lines.some(l=>l.name==='Adder Rock link')?refreshDraft(islandLabels(prior)):null
}
export function initialLine(data,params){
 const name=params.get('view')==='adder-link'?'Adder Rock link':
   ['pods','stages','excavate','lining'].includes(params.get('service'))||params.get('view')==='loop'||
   params.get('guide')==='junner'||params.get('stop')==='junner'?'Dunwich':null;
 const index=data.lines.findIndex(l=>l.name===name);
 return index<0?data.active:index
}

// Moreton is a view of the current project. Inspecting it must never alter
// the active line, add geometry or write a copy over an existing draft.
export const onMoretonMap=({lon,lat})=>lat>-27.363&&lon<153.54;
export function moretonOptions(lines,active){
 const line=lines[active],named=l=>/^Mulgumpin(?: \d+)?$/.test(l.name);
 const empty=lines.findIndex(l=>named(l)&&!l.loop&&!l.points.length);
 let name='Mulgumpin',n=1;
 while(lines.some(l=>l.name===name))name='Mulgumpin '+(++n);
 const full=lines.reduce((sum,l)=>sum+l.points.length,0)>=maxHandles;
 const canStart=!full&&empty!==active&&(empty>=0||lineCount(lines)<maxLines);
 // A named line may start at Amity by choice. Existing or renamed lines
 // already on the island can also be extended with the destination picker.
 const local=line.points.some(onMoretonMap);
 const canAdd=!full&&!line.loop&&line.points.length<250&&(!line.points.length||local||named(line));
 return {empty,name,canStart,canAdd,full}
}
