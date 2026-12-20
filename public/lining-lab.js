// The two mixes use separate batches. Every strength check destroys a specimen.
export function trialHours(value) {
  const hours = Number(value)
  return Number.isFinite(hours) && hours >= 0.01 && hours <= 10000 ? hours : 8
}

export function labPlan(hours, days, batches, repeats) {
  if (trialHours(hours) !== hours || !Number.isInteger(days) || days * 24 <= hours || days > 1000 ||
      !Number.isInteger(batches) || batches < 1 || batches > 20 ||
      !Number.isInteger(repeats) || repeats < 1 || repeats > 10) return null
  const mixes = ['Reference', 'Geopolymer']
  const ages = [['Proposed lift', hours], ['Later strength', days * 24]]
  const specimens = []
  for (const mix of mixes) {
    for (let batch = 1; batch <= batches; batch++) {
      for (const [stage, age] of ages) {
        for (let copy = 1; copy <= repeats; copy++) {
          const id = [mix[0], batch, stage[0], copy].join('-')
          specimens.push([id, mix, batch, stage, age])
        }
      }
    }
  }
  return {specimens, perAge: mixes.length * batches * repeats, batches, repeats}
}

// Only fixed descriptions and validated numbers enter the spreadsheet.
export function labSheet(plan) {
  const header = ['Specimen ID','Mix','Batch within mix','Test stage','Planned age (hours)',
    'Mix revision','Sand lot and sample report','Cast date and time','Curing log','Actual age (hours)',
    'Specimen dimensions','Test method and revision','Compressive strength (MPa)',
    'Criteria reference','Laboratory and report','Exceptions or failed test','Reviewer and date']
  const rows = plan.specimens.map(row => row.concat(Array(header.length - row.length).fill('')))
  return [header,...rows].map(row => row.join(',')).join('\r\n')+'\r\n'
}

function mountLab(form) {
  const el = name => form.elements.namedItem(name)
  const hours = trialHours(new URLSearchParams(location.search).get('cureHours'))
  el('lift').value = hours
  el('later').value = Math.max(28,Math.floor(hours / 24) + 1)
  const download = document.getElementById('lab-download')
  const specimenGrid = document.getElementById('lab-grid')
  const dotGrid = document.createElement('div')
  dotGrid.className = 'lab-samples'
  let plan
  function update() {
    const [lift,later,batches,repeats] = ['lift','later','batches','repeats'].map(key=>el(key).valueAsNumber)
    plan = labPlan(lift,later,batches,repeats)
    download.disabled = !plan
    specimenGrid.replaceChildren()
    el('count').textContent = plan ?
      '2 mixes × '+batches+' batches × 2 ages × '+repeats+' specimens = '+plan.specimens.length+' tests' :
      'Check the four inputs. The later test must come after the proposed lift.'
    if (!plan) return
    // One row per mix and age. A gap separates independently mixed batches.
    for (const [age,name] of [[lift+' hours','Lift'],[later+' days','Later']]) {
      const card = document.createElement('div')
      const title = document.createElement('strong')
      title.textContent = name+' · '+age
      card.append(title)
      for (const mix of ['Reference','Geopolymer']) {
        const row = dotGrid.cloneNode()
        row.setAttribute('aria-hidden','true')
        for (let b=0;b<batches;b++) {
          const group = document.createElement('span')
          for (let r=0;r<repeats;r++) group.append(document.createElement('i'))
          row.append(group)
        }
        card.append(mix+' · '+plan.perAge/2,row)
      }
      specimenGrid.append(card)
    }
  }
  form.addEventListener('input',update)
  form.addEventListener('submit',event=>event.preventDefault())
  download.addEventListener('click',()=>{
    update()
    if (!plan) return
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([labSheet(plan)],{type:'text/csv;charset=utf-8'}))
    a.download='dunwich-strength-specimens.csv'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  })
  update()
}

if (typeof document !== 'undefined') mountLab(document.getElementById('lab-plan'))
