export const patterns={cross:'Studded arms',rollerCross:'Recessed discs',radial:'Radial tools',clusters:'Clustered tools',compact:'Centre discs',spokes:'Open spokes',slots:'Slotted shield',disc:'Disc cutters',hybrid:'Mixed tools'};
export const version='sandworm-cutterheads-v1';
export function cleanReference(raw){
 const str=(s,max)=>{if(typeof s!=='string'||s.length>max||!s.trim())throw Error('Check the name, source and notes.');return s.trim()};
 const name=str(raw.name,85),observation=str(raw.observation,500);
 const photo=raw.photo;
 if(photo!==undefined&&(typeof photo!=='string'||photo.length>900000||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(photo)))throw Error('Use a saved image from the library.');
 const url=photo&&!raw.url?null:new URL(str(raw.url,1000));
 if(url&&(!['https:','http:'].includes(url.protocol)||url.username||url.password))throw Error('Use a public http or https link.');
 if(typeof raw.pattern!=='string'||!Object.hasOwn(patterns,raw.pattern))throw Error('Choose a face layout.');
 return {name,url:url?.href||'',observation,pattern:raw.pattern,site:'Personal reference',source:url?.hostname||'',...(photo?{photo}:{})}
}
export function mergeLibrary(saved,collection){
 if(collection?.version!==version||!Array.isArray(collection.additions))throw Error('Choose a Sandworm cutterhead collection.');
 const result=[...saved];
 for(const source of collection.additions){
   const r=cleanReference(source);
   if(!result.some(o=>o.url===r.url&&o.name===r.name&&o.pattern===r.pattern&&o.observation===r.observation&&o.photo===r.photo))result.push(r)
 }
 return result
}
