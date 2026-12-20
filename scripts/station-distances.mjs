import {existsSync, readFileSync, writeFileSync} from 'node:fs'
import {travelRoutes} from '../public/travel-routes.js'

const {lines, stops} = travelRoutes()
const rows = [[
  'Line', 'Start station', 'End station',
  'Section length (m, drawn design only)', 'End chainage (m, drawn design only)'
]]
for (const line of lines) {
  const count = line.stops.length
  if (line.distances.length !== count - (line.loop ? 0 : 1)) {
    throw Error('Unexpected station count for ' + line.name)
  }
  // Start each line at zero. Accumulate unrounded distances so the final
  // chainage matches Studio even when rounded section lengths do not sum.
  let chainage = 0
  for (const [i, metres] of line.distances.entries()) {
    const from = stops[line.stops[i]]
    const to = stops[line.stops[(i+1) % count]]
    if (!from?.name || !to?.name || !Number.isFinite(metres) || metres <= 0) {
      throw Error('Invalid section ' + (i+1) + ' on ' + line.name)
    }
    chainage += metres
    rows.push([line.name, from.name, to.name, metres.toFixed(2), chainage.toFixed(2)])
  }
  if (Math.abs(chainage-line.length) > 1e-6) throw Error('Incomplete line ' + line.name)
}

const quote = value => '"' + value.replaceAll('"','""') + '"'
const csv = rows.map(row => row.map(quote).join(',')).join('\r\n') + '\r\n'
const file = new URL('../public/station-distances.csv', import.meta.url)
if (process.argv.includes('--check')) {
  if (!existsSync(file) || readFileSync(file,'utf8').replace(/\r?\n/g,'\r\n') !== csv) {
    throw Error('Refresh station distances with node scripts/station-distances.mjs')
  }
} else {
  writeFileSync(file, csv, 'utf8')
}
console.log(`${rows.length-1} station sections on ${lines.length} lines`)
