// Queensland's Minjerribah Visitor Research Program, UQ Round 3, Fig 7,
// printed p24. July 2020–June 2021, thousands of one-way water-taxi trips.
// Totals were observed, composition estimated. These pandemic-era figures
// supply relative monthly weights only. Using them for car arrivals too is
// an assumption until monthly vehicle manifests are available.
// https://www.publications.qld.gov.au/ckan-publications-attachments-prod/resources/6b307bcd-e698-4c24-ada6-06cc473e588c/minjerribah-uq-visitor-research-report-round-3.pdf?ETag=17d9556498318d1a740ab063a4631c22#page=40
const monthly = {
  day: [10,9,12,13,14,17,15,11,11,12,10,13],
  stay: [18,15,21,22,24,28,26,18,18,21,18,23],
  commute: [28,29,33,30,31,30,32,28,29,31,30,30]
}

// Queensland state schools and full-day public holidays in Redland City.
// The 11 August show holiday is local. Christmas Eve is part-day only.
// https://education.qld.gov.au/about/Documents/2025-teachers-school-calendar.pdf
// https://education.qld.gov.au/about/Documents/school-calendar.pdf
// https://www.qld.gov.au/recreation/travel/holidays/queensland-public-holiday-dates-for-2025
// https://www.qld.gov.au/recreation/travel/holidays/public
// https://www.qld.gov.au/recreation/travel/holidays/show
const holidays = new Set([
  '2025-08-11','2025-10-06','2025-12-25','2025-12-26',
  '2026-01-01','2026-01-26','2026-04-03','2026-04-04','2026-04-05',
  '2026-04-06','2026-04-25','2026-05-04'
])

function school(date) {
  if (date >= '2025-12-13' && date <= '2026-01-26') return 'summer'
  if (date <= '2025-07-13' || (date >= '2025-09-20' && date <= '2025-10-06') ||
      (date >= '2026-04-03' && date <= '2026-04-19') || date >= '2026-06-27') return 'school'
  return 'ordinary'
}

// Daily preferences are scenario assumptions. Overnight arrivals favour
// Friday/Saturday, day trips favour weekends and public holidays. Christmas
// week and Easter get the full peak weight. Normalising within each month
// concentrates a fixed demand rather than counting extra visitors twice.
function preference(day, kind, peak) {
  const {date,weekday,holiday,calendar,peakWeek} = day
  const off = weekday >= 5 || holiday
  if (kind === 'commute') return off ? 0.5 : 1
  if (peakWeek || (date >= '2026-04-03' && date <= '2026-04-06')) return peak
  const busy = kind === 'stay' ? weekday === 4 || weekday === 5 || holiday : off
  const share = (busy ? 0.6 : 0) + (calendar === 'ordinary' ? 0 : 0.4)
  return 1 + share * (peak - 1)
}

// Round cumulative counts at each boundary. Allocating the remainder at the
// end keeps small groups and annual totals exact, even for a single booking.
function split(total, weights) {
  const sum = weights.reduce((a,b) => a+b, 0)
  let used = 0, weight = 0
  return weights.map((part, i) => {
    weight += part
    const end = i === weights.length - 1 ? total : Math.round(total * (weight / sum))
    const count = end - used
    used = end
    return count
  })
}

/**
 * July 2025 to June 2026, Queensland local dates, Monday = 0. Foot fields
 * count visiting people, car fields count whole vehicles including their
 * driver, and commutes count separate resident/worker return journeys.
 * Annual inputs are scenarios, not an observed patronage series.
 */
export function travelCalendar({visits=420000, dayShare=38.3, occupants=3, commutes=288000,
                                waterShare=260/4.2, peak=1.8}={}) {
  if (![visits, commutes].every(n => Number.isSafeInteger(n) && n >= 0))
    throw new RangeError('Visits and commutes must be non-negative whole numbers.')
  if (![dayShare, waterShare].every(n => Number.isFinite(n) && n >= 0 && n <= 100))
    throw new RangeError('Trip shares must be between 0 and 100 per cent.')
  if (!Number.isInteger(occupants) || occupants < 1 || occupants > 8)
    throw new RangeError('Choose one to eight people per car.')
  if (!Number.isFinite(peak) || peak < 1 || peak > 4)
    throw new RangeError('Choose a peak weight from 1 to 4.')

  const day = Math.round(visits * dayShare / 100), stay = visits - day
  // Keep visitor and day-trip headcounts exact. The closest feasible car
  // total can differ slightly from the target when a party would be split.
  const maxDay = Math.floor(day / occupants), maxStay = Math.floor(stay / occupants)
  const cars = Math.min(maxDay + maxStay, Math.round(visits * (100-waterShare) / 100 / occupants))
  const carDay = Math.max(cars - maxStay, Math.min(cars, maxDay, Math.round(day * (100-waterShare) / 100 / occupants)))
  const carStay = cars - carDay
  const demand = [
    ['footDay', day - occupants * carDay, 'day'], ['footStay', stay - occupants * carStay, 'stay'],
    ['carDay', carDay, 'day'], ['carStay', carStay, 'stay'], ['commutes', commutes, 'commute']
  ]

  const months = Array.from({length:12}, () => [])
  // UTC is used solely to step through calendar dates, independent of the
  // time zone of the browser or the machine running a test.
  for (let i = 0; i < 365; i++) {
    const stamp = new Date(Date.UTC(2025, 6, 1 + i))
    const date = stamp.toISOString().slice(0, 10)
    months[(stamp.getUTCMonth()+6)%12].push({
      date, weekday:(stamp.getUTCDay()+6)%7, calendar:school(date), holiday:holidays.has(date),
      peakWeek:date >= '2025-12-26' && date <= '2026-01-01'
    })
  }
  for (const [field, total, kind] of demand) {
    const byMonth = split(total, monthly[kind])
    months.forEach((days, m) => {
      const counts = split(byMonth[m], days.map(d => preference(d, kind, peak)))
      days.forEach((d, i) => { d[field] = counts[i] })
    })
  }
  return months.flat()
}
