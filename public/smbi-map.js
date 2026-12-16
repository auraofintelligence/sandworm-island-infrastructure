// North-up QSat mosaic shared by the street builder, subway and public tour.
// Geographic extent and attribution in qsat-credits.txt.
import {local} from './tunnel-plan.js';
export const bayAerial={file:'images/smbi-qsat.jpg',nw:[153.235,-27.505],se:[153.475,-27.745]};
export const lineColours={russell:'#dfa6ff',main:'#63f6da',spur:'#ffb55c'};
const [x,y]=local(bayAerial.nw),[right,bottom]=local(bayAerial.se);
export const imageSize=2000;
export const metrePerUnit=(bottom-y)/imageSize;
export const aspect=(right-x)/(bottom-y);
export function imagePoint(point){
 const [u,v]=local(point);
 return [(u-x)/(right-x)*imageSize,(v-y)/(bottom-y)*imageSize]
}
