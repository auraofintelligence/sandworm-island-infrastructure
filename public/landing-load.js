// Passenger limits include everyone travelling in a vehicle. The deck
// figures are car-equivalent spaces. A larger vehicle may need several.
// https://www.sealink.com.au/north-stradbroke-island/ferry-information/sealink-seq-ferries/
// https://media.caapp.com.au/pdf/ms2hyj/76429510-467e-4b46-8e2b-88acc29d3170/12.%20Vol%201%20Appendix%20L.pdf#page=16
// https://www.seaspeedcats.com/boat/21metrestraddyferrydesign/
// https://www.redland.qld.gov.au/download/downloads/id/618/6_november_2013_-_coordination_committee_report_attachment_8_of_13.pdf#page=98
const boats = [
  {id:'yalingbila', name:'Yalingbila', seats:198, slots:0, tile:0,
    note:'SeaLink passenger ferry to Junner Street.'},
  {id:'legacy', name:'Legacy', seats:150, slots:0, tile:1,
    note:'One Mile example using the Legacy design capacity. The Flyer may use another boat.'},
  {id:'minjerribah', name:'Minjerribah', seats:398, slots:52, tile:2,
    note:'Estimated space for 52 cars. Trailers and trucks take more room.'},
  {id:'breeze', name:'Sea Breeze', seats:295, slots:60, tile:3,
    note:'Estimated space for 60 cars. Everyone in a car counts towards the passenger limit.'},
  {id:'quandamooka', name:'Quandamooka', seats:395, slots:52, tile:4,
    note:'Example extra crossing with an estimated 52 car spaces.'},
  {id:'calypso', name:'Calypso', seats:250, slots:0, tile:5,
    note:'Historical comparison only. Redland City Council listed this capacity in 2013.'}
]

export const vessels = Object.freeze([
  ...boats,
  {id:'both', name:'Both landings', seats:boats[0].seats + boats[1].seats, slots:0, tile:0,
    note:'Yalingbila at Junner Street and Legacy at One Mile arrive together.'}
].map(Object.freeze))

export const boatLimits = Object.freeze(Object.fromEntries(
  vessels.map(({id,seats,slots}) => [id, Object.freeze({seats,slots})])
))

function bound(value, min, max, fallback) {
  const n = typeof value === 'string' && value.trim() ? Number(value) : value
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback
}

// One landing wave. Every bus comes with all its places available and serves
// the same queue. The season model handles stop order and connecting times.
export function landingLoad({id='yalingbila', people, cars, occupants, busShare, buses, seats} = {}) {
  if (!Object.hasOwn(boatLimits, id)) throw new RangeError('Choose a listed ferry or both landings.')
  const vessel = boatLimits[id]
  people = Math.round(bound(people, 0, vessel.seats, vessel.seats))
  occupants = Math.round(bound(occupants, 1, 8, 3))
  const maxCars = Math.min(vessel.slots, Math.floor(people / occupants))
  cars = Math.round(bound(cars, 0, maxCars, 0))
  busShare = bound(busShare, 0, 100, 100)
  buses = Math.round(bound(buses, 0, 12, 3))
  seats = Math.round(bound(seats, 1, 120, 50))

  const drivers = cars * occupants
  const walkers = people - drivers
  const queue = Math.round(walkers * busShare / 100)
  const other = walkers - queue
  const needed = Math.ceil(queue / seats)
  const boarded = Math.min(queue, buses * seats)
  const waiting = queue - boarded
  const loads = Array.from({length:buses}, (_,i) => Math.max(0, Math.min(seats, queue - seats * i)))
  return {people,cars,maxCars,drivers,walkers,other,queue,boarded,waiting,needed,loads}
}
