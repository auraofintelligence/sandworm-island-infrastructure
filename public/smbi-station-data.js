const names={main:'Island line',russell:'Russell local',spur:'Coochi shuttle'};

// The passenger model shares the main line's point object at each interchange.
// Use that identity, since names can repeat and the map can be reversed.
export function smbiStationData(model,current=model.main.points[0]){
 const stations=[],index=new Map();
 for(const line of model.active){
   const stops=[...line.stations].map(([i,place])=>({point:line.points[i],place}));
   stops.forEach(({point,place},i)=>{
     const {name,lat,lon,depth}=point;
     if(!index.has(point)){
       const {street,island}=place;
       index.set(point,stations.length);
       stations.push({name,lat,lon,ports:[],context:street+' · '+island+' Island'})
     }
     const previous=stops[i-1]??(line.route.loop?stops.at(-1):null);
     const next=stops[i+1]??(line.route.loop?stops[0]:null);
     // Depth is positive down from the arbitrary zero in the SMBI profile.
     stations[index.get(point)].ports.push({
       line:names[line.id],levelM:depth===0?0:-depth,datum:'SMBI trial zero',
       previous:previous?.point.name??null,next:next?.point.name??null,lat,lon
     })
   })
 }
 if(!index.has(current))return null;
 return {network:'SMBI',title:'SMBI inter-island subway',stations,selected:index.get(current)}
}
