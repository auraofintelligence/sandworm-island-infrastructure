// Pixel coordinates on the supplied 1,920 px north-up aerial with the 10 m bar.
// The Gold Cats pontoon is at (342,530). The toilet clearing anchors the station.
// Distances and grades are illustrative pending a survey.
export const scale=11.6;
export const at=(u,v)=>[(u-544)/scale,(v-853)/scale];
export const ramp=[[606,741],[666,822],[734,772],[674,691]];
export const coast=[
 [10.4,1238],[85,1203],[110,1158],[138,1053],[182,989],[236,944],[302,892],
 [365,831],[418,793],[482,765],[567,753],...ramp,
 [665,669],[652,614],[659,515],[691,485],[753,455],[796,438],
 [868,374],[945,302],[1035,204],[1080,158],[1122,167],[1160,185],
 [1204,270],[1327,360],[1370,405],[1420,500],[1470,555],[1505,524],
 [1470,411],[1438,322],[1398,249],[1340,181],[1304,100],[1285,64.2]
];
export const landing=[577,789],pontoonCentre=[342,530];
export const bays=[[-2.85,-4.7,'car'],[-.1,-4.7,'suv'],[5.665,-4.58,'car']];
export function roadAxis(x){
 // The centre line bends south just past the ramp entrance.
 const u=544+x*scale;
 return (878+31*Math.max(0,Math.min(1,(u-620)/340))-853)/scale;
}
export function shuttleRoute(T){
 const east=[110,85,45,35,29,20,14,8,2,-6];
 const p=[...east.map(x=>[x,roadAxis(x)+1.95]),
 [-10,4.5],[-13,6],[-16,9.7],[-19.7,14],[-21.3,18],[-20.5,22.7],
 [-19,27],[-20.4,31.1],[-24.5,33.3],[-28.6,32.2],[-31.1,28.6],[-31,24.8],
 [-28.8,20.4],[-25.4,15.8],[-21.6,11.1],[-17,5.6],[-13.5,2],[-10,.44],
 ...east.slice().reverse().map(x=>[x,roadAxis(x)-1.95])];
 return new T.CatmullRomCurve3(p.map(([x,z])=>new T.Vector3(x,.061,z)));
}
export const trafficPhases=[['bus',.148],['car',.47],['suv',.77]];
