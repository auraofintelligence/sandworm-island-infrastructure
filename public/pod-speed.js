// Existing trial setting. A selectable ceiling, not an operating recommendation.
export const defaultCruise=36
export const maxCruise=120
export function checkSpeed(kmh){
 if(!Number.isFinite(kmh)||kmh<1||kmh>maxCruise)throw RangeError('Choose a pod speed from 1 to 120 km/h')
 return kmh/3.6
}

// Like the Studio energy estimate, assume symmetric 1 m/s² acceleration
// and braking, starting and ending at rest. No platform time is included.
export function podRun(metres,kmh=defaultCruise){
 const limit=checkSpeed(kmh)
 if(!Number.isFinite(metres)||metres<0)throw RangeError('Invalid travel distance')
 if(!metres)return {seconds:0,peakKmh:0}
 const peak=Math.min(limit,Math.sqrt(metres))
 return {seconds:metres/peak+peak,peakKmh:Math.min(kmh,peak*3.6)}
}
