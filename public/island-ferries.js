import {boatLimits} from './landing-load.js'

// Local clock minutes, Queensland. Each pair is [leave Cleveland, leave island].
// Base timetables checked December 2026. Actual sailings and vessel assignments
// can change. A scheduled place is neither a booking nor an observed passenger.
// https://www.sealink.com.au/north-stradbroke-island/ferry-information/timetable/
// https://www.flyer.com.au/timetable
const junner = [
  [285,315], [345,375], [405,435], [465,495], [540,570], [615,645],
  [690,720], [765,795], [840,870], [930,975], [1020,1050], [1095,1125], [1155,1185]
]
const oneMile = [
  [285,315], [345,375], [405,435], [465,495], [540,570], [615,645],
  [690,720], [765,795], [840,870], [930,975], [1005,1050], [1080,1125], [1155,1185]
]
const minjerribah = [[360,420], [480,540], [630,690], [780,840], [930,990]]
const breeze = [[420,480], [570,630], [720,780], [840,900], [990,1050]]

// First extra serves morning demand, second serves afternoon departures.
// Each set assumes its own reserve vessel. Its round trips leave enough time
// for both crossings and turns. Berth, crew and boat availability are unverified.
const passengerRelief = [[435,465], [975,1005], [580,610], [885,915]]
const carRelief = [[450,510], [900,960], [600,660], [750,810]]
const extras = (pairs, count) => pairs.slice(0, Math.max(0, Math.min(4, count)))
const places = value => Number.isFinite(+value) ? Math.max(0, Math.floor(+value)) : 0

// Use the Flyer's onboard estimate for One Mile (the homepage quotes ~25 min)
// and the longer end of SeaLink's 45–50 minute range for vehicle ferries.
// https://www.flyer.com.au/onboard-our-boats
export function crossingMinutes(run) {
  return run.vehicle ? 50 : run.port === 'one' ? 20 : 25
}

// Passenger caps and car-equivalent spaces constrain the same sailing. Count
// vehicle occupants (including drivers) within the person cap. A coach or a
// trailer can take several spaces. The Flyer default uses Legacy's 150-person
// design as a proxy. The operator may assign another boat to any sailing.
// https://www.seaspeedcats.com/boat/21metrestraddyferrydesign/
// https://www.sealink.com.au/north-stradbroke-island/ferry-information/sealink-seq-ferries/
// Toondah Harbour Maritime Structures (2022), table 4-2, car spaces only
// https://media.caapp.com.au/pdf/ms2hyj/76429510-467e-4b46-8e2b-88acc29d3170/12.%20Vol%201%20Appendix%20L.pdf#page=16
export function ferryRuns({
  weekday=0, summer=false, holiday=false, christmas=false,
  extraJunner=0, extraOne=0, extraCar=0,
  loss='none', lossStart=0, lossEnd=0,
  flyer=boatLimits.legacy.seats, yalingbila=boatLimits.yalingbila.seats,
  mSlots=boatLimits.minjerribah.slots, sbSlots=boatLimits.breeze.slots
}={}) {
  const runs = []
  const inWindow = minute => minute >= lossStart && minute < lossEnd
  function add(service, ship, pairs, seats, slots=null, extra=false) {
    const vehicle = slots !== null
    const port = service === 'one' ? 'one' : 'junner'
    const crossing = crossingMinutes({port,vehicle})
    const affected = loss === (extra ? 'extra' : service)
    for (const [leave, depart] of pairs) {
      // Planning assumption: if either scheduled departure is lost, withdraw
      // the whole round trip rather than leaving a boat at the wrong terminal.
      const arrive = leave + crossing
      const cancelled = affected && (inWindow(leave) || inWindow(depart))
      runs.push({port, vehicle, ship, arrive, depart, seats:places(seats),
        slots:places(slots), extra, cancelled})
    }
  }

  // Monday = 0. On Christmas Day SeaLink starts one sailing later, with
  // no late pair. Its first arrival has no connecting bus. Cars run as usual.
  const seaLink = christmas ? junner.slice(1) : weekday >= 4 ? [...junner, [1215,1245]] : junner
  add('junner', 'Yalingbila', seaLink, yalingbila)
  // https://www.flyer.com.au/christmas-day-timetable links a 2025 schedule.
  // Exclude unconfirmed Christmas Flyer capacity until the new times are known.
  if (!christmas) {
    const late = weekday >= 3 || summer || holiday
    add('one', 'Stradbroke Flyer', late ? [...oneMile, [1230,1260]] : oneMile, flyer)
  }
  add('minjerribah', 'Minjerribah', minjerribah, boatLimits.minjerribah.seats, mSlots)
  add('breeze', 'Sea Breeze', breeze, boatLimits.breeze.seats, sbSlots)
  add('junner', 'Junner Street relief', extras(passengerRelief, extraJunner), yalingbila, null, true)
  add('one', 'One Mile relief', extras(passengerRelief, extraOne), flyer, null, true)
  add('quandamooka', 'Quandamooka', extras(carRelief, extraCar),
    boatLimits.quandamooka.seats, boatLimits.quandamooka.slots, true)
  return runs.sort((a,b) => a.arrive - b.arrive || a.depart - b.depart)
}
