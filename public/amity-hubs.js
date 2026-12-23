import {amityStudy,yardNames} from './amity-network.js'

// Two possible yards for the same stations. Neither is the base. Visitors can
// compare one, the other or both working together on every Amity map.
export const hubs=['claytons','reserve']
export const hubChoices={claytons:yardNames.claytons,reserve:yardNames.reserve,both:'Both'}
export const hubNotes={
 claytons:'The Anglican Diocese owns 82 Claytons Road. Nothing could happen there unless the Diocese agreed.',
 reserve:'Reserve South is public land in the sports and recreation reserve. Government, council, Quandamooka rights holders and the community would all have a say. From here, the straight tunnel to Amity Point would pass about 17 m under the cricket field and the club sheds.',
 both:'Solid lines start at 82 Claytons Road, owned by the Anglican Diocese. Dashed lines start at Reserve South, which is public land. The yards could compete or work together.'
}
export const caution='Every station here is guesswork, drawn to get people talking. No owner, council or agency has agreed to any of it. Move the lines, shift the stations and show us a better way.'
export const hubsFor=choice=>choice==='both'?hubs:[Object.hasOwn(yardNames,choice)?choice:'claytons']
export const hubStudies=(T,choice='both',tie='separate')=>hubsFor(choice).map(yard=>amityStudy(T,yard,tie))
export const dashed=yard=>yard==='reserve'
export function hubButtons(choice,attribute='data-hub'){
 return Object.entries(hubChoices).map(([key,name])=>'<button type="button" '+attribute+'="'+key+'" aria-pressed="'+(key===choice)+'">'+name+'</button>').join('')
}
