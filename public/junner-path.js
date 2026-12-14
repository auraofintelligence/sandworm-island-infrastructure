import {profile} from './station-profile.js';

// Local metres on the Queensland concept sheet. The straight station section
// ends at the cutaway. The editable network in Tunnel Studio owns the route.
export const junner=Object.freeze({x:62,z:-34,half:45,landing:-24,passageWidth:5});
const {x,z,half,landing}=junner;
const platformZ=profile.trackZ-profile.spacing;
const rearZ=platformZ-profile.platformWidth/2;

// The rail group rotates 90° about Y. The lift stays in the hall frame.
export const railPoint=(along,depth=profile.trackZ)=>[x+(depth-profile.trackZ),z-along];
export const platformSite={
 x,z,faceX:x+4.85,backX:railPoint(landing,rearZ)[0],westZ:z-half,eastZ:z+half
};
export const walk=[
 [3.1,17.2],[3.1,21.9],[8,21.9],[10,18],railPoint(landing,rearZ),railPoint(landing,platformZ)
];
export const toRailCamera=([angle,tilt,a,y,d,height])=>{
 const [xx,zz]=railPoint(a,d);
 return [angle+Math.PI/2,tilt,xx,y,zz,height]
};
