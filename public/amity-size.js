// One tunnel size behind every Amity view. The main machine cuts 4.5 m and
// leaves a wall 4.34 m across the outside, 3.86 m clear inside. Metres.
import {comparison} from './mallon-production.js'

const full=comparison()
export const cut=4.5,bore=4.34,r=bore/2
export const clearRadius=full.inner/full.outer*r
// From the middle of the tunnel down to the road, and to a carrier's flat bed.
export const roadDown=.784*r,bedLevel=-.49*r
