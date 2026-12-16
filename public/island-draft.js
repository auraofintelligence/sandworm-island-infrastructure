import {straddieStart,islandLabels} from './straddie-start.js?v=13';
import {concept,loadDraft} from './tunnel-concept.js?v=10';

// A dedicated autosave keeps the former standalone Studio draft recoverable.
export const islandKey='sandworm.straddie.v11';
export function islandDraft(storage){
 const saved=storage.getItem(islandKey);
 if(saved)return islandLabels(concept(JSON.parse(saved)));
 const prior=loadDraft(storage);
 return prior?.title===straddieStart().title||prior?.lines.some(l=>l.name==='Adder Rock link')?islandLabels(prior):null
}
export function initialLine(data,params){
 const name=params.get('view')==='adder-link'?'Adder Rock link':
   ['pods','stages','excavate','lining'].includes(params.get('service'))||params.get('view')==='loop'||
   params.get('guide')==='junner'||params.get('stop')==='junner'?'Dunwich':null;
 const index=data.lines.findIndex(l=>l.name===name);
 return index<0?data.active:index
}
