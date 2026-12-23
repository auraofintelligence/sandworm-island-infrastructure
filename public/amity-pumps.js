// Approximate visible landmarks read from the Queensland Latest State Program
// aerial layer and reconciled with the operating diagrams linked below.
// Each jetty marker denotes an array of submerged pumps, never a surveyed
// pump location. Deliberately omit buried infrastructure alignments.
export const pumpViews={
 spit:[153.4276,-27.9354,.015,.0152],
 tweed:[153.5466,-28.16675,.029,.017]
}

// [label, longitude, latitude, label side, vertical offset in CSS pixels]
export const pumpSites={
 spit:{
  house:['Pump house',153.42745,-27.93873,-1,-20],
  intake:['Intake pump',153.42353,-27.94065,-1,8],
  jets:['10 jet pumps',153.43123,-27.93855,1,-18],
  outlet:['South Stradbroke outlet',153.42847,-27.92991,-1,10]
 },
 tweed:{
  house:['Letitia pump house',153.55433,-28.17282,-1,11],
  intake:['River intake pump',153.5512,-28.17058,-1,-16],
  jets:['10 jet pumps',153.55724,-28.17209,1,-26],
  outlet:['Snapper East outlet',153.55006,-28.16252,1,-17]
 }
}

export function pumpAnnotations(mode,arrow,label){
 if(!Object.hasOwn(pumpSites,mode))return
 // Gold arrows only show possible alongshore drift after discharge.
 if(mode==='spit')arrow([[153.42955,-27.9298],[153.4298,-27.9288],[153.4295,-27.9278]])
 else arrow([[153.5509,-28.1623],[153.5504,-28.1607],[153.5489,-28.1606],[153.546,-28.162],[153.542,-28.165],[153.539,-28.1656],[153.5354,-28.164],[153.532,-28.165]])
 for(const marker of Object.values(pumpSites[mode]))label(...marker)
 if(mode==='spit')label('Gold Coast Seaway',153.4308,-27.9343,1,0)
 else label('Kirra',153.5355,-28.16535,-1,12)
}

const gcwa='https://gcwa.qld.gov.au/wp-content/uploads/2022/06/Sand-Bypass-System-Brochure-V2.pdf#page=4'
const stadium='https://s3-ap-southeast-2.amazonaws.com/gcwa-www/wp-content/uploads/2017/05/08161519/AccessNeedsStudy_Final_20Dec2010.pdf#page=56'
const tweed='https://www.tweedsandbypass.nsw.gov.au/__data/assets/pdf_file/2025/april/CA25_TSB_EMR_May_2023-April_2024.pdf'
const link=(url,title)=>`<a href="${url}" target="_blank" rel="noopener">${title}&nbsp;↗</a>`
const note='<p class="acFine">Pins mark approximate sites on aerial photographs. Gold shows possible drift. The exact positions of buried pipes and individual underwater pumps are unverified.</p>'

export function pumpStory(mode){
 if(mode==='spit')return `
  <h4>Two pumping stations at The Spit</h4>
  <p>The small station beside the ${link(stadium,'Marine Stadium')} ramp draws water. The pump house at the foot of the ocean jetty boosts the pressure to power ten jet pumps beneath the jetty.</p>
  <p>Sand and water flow back to the pump house. It drains off excess water and pumps the mixture under the Seaway to South Stradbroke. The authority reports ${link(gcwa,'about 500,000 m³ a year')}.</p>${note}`
 if(mode==='tweed')return `
  <h4>Letitia pumps the sand. Snapper receives it.</h4>
  <p>The short river jetty supplies water to the Letitia Spit pump house. A high-pressure pump there powers ten jet pumps under the long ocean jetty.</p>
  <p>Sand returns to the pump house. One or two pumps push it under the Tweed River, depending on the outlet. Snapper Rocks East is the main outlet. Snapper West and Kirra are alternatives.</p>
  <p class="acFine">${link(tweed+'#page=154','Tweed site photos')} · ${link(tweed+'#page=155','Outlets')} · ${link(tweed+'#page=162','How the pumps work')}</p>${note}
  <h4>Sand pumped each month</h4>`
 return ''
}
