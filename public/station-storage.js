import {straddieStart} from './straddie-start.js?v=13';
import {gravityStorage} from './mallon-allocation.js';
import {bays,example} from './gravity-dispatch.js';

// Independent sand weights in dedicated shafts down to a trial platform
// level. Diameter is the inside of the sand compartment, not the bore.
export const stationDefaults=Object.freeze({
  count:bays,mass:example.tonnes/bays,density:1.6,diameter:3.5,
  casing:.4,head:2,landing:1,motor:example.motor,generator:example.generator
});

export function stationStorage(terrain,options={}){
  const settings={...stationDefaults,...options};
  const {count,mass,density,diameter,casing,head,landing,motor,generator,grounds={},project=straddieStart()}=settings;
  for(const key of Object.keys(stationDefaults)){
    const n=settings[key];
    if(!Number.isFinite(n)||n<0||(!n&&!['head','landing','casing'].includes(key))||
       (['motor','generator'].includes(key)&&n>100)||(key==='count'&&!Number.isSafeInteger(n))){
      throw new RangeError('Invalid station storage setting: '+key)
    }
  }
  const tonnes=count*mass,volume=tonnes/density;
  const body=mass/density/(Math.PI*(diameter/2)**2)+casing;
  const reserve=body+head+landing;
  const stations=new Map();
  for(const line of project.lines)for(const marker of line.points){
    const {name,lon,lat}=marker;
    if(!name)continue;
    // In Studio, depth is positive *below sea level*. It is not a distance
    // measured from this hilltop. Keep V11's first marker for shared stops.
    const platform=-marker.depth;
    if(!stations.has(name)){
      const key=lon.toFixed(6)+','+lat.toFixed(6);
      const sample=terrain?.points?.[key];
      const override=Object.hasOwn(grounds,name);
      if(override&&!Number.isFinite(grounds[name]))throw new RangeError('Invalid elevation for '+name);
      const ground=override?grounds[name]:Number.isFinite(sample)?sample:null;
      const depth=ground===null?null:ground-platform;
      const travel=depth===null?null:Math.max(0,depth-reserve);
      const stored=travel===null?null:gravityStorage(tonnes,travel);
      const charge=stored===null?null:stored*100/motor;
      const kwh=stored===null?null:stored*generator/100;
      stations.set(name,{name,lon,lat,key,platform,ground,depth,travel,stored,charge,kwh,
        source:override?'assumed':ground===null?'missing':'terrain',sample:sample??null,
        body,reserve,tonnes,volume,count,lines:[],levels:[],manual:false,shared:false})
    }
    const station=stations.get(name);
    if(!station.lines.includes(line.name))station.lines.push(line.name);
    if(!station.levels.includes(platform))station.levels.push(platform);
    station.manual||=!!marker.levelSet;
    station.shared=station.lines.length>1
  }
  return [...stations.values()].sort((a,b)=>(b.kwh??-1)-(a.kwh??-1)||a.name.localeCompare(b.name,'en-AU'))
}
