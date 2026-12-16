// Separate the cash book from the hypothetical A$ million export model.
// Each line is at one stage only. All amounts in this file are integer cents.
export const kinds={
  funding:'External funding', capital:'Patient capital from fund', sale:'Customer income',
  cost:'Project spending', principal:'Principal back to fund', distribution:'Earnings to fund',
  case:'Business case evidence'
}
export const scopes={proof:'Dunwich proof',export:'Export programme',coast:'Coastal products',general:'Whole business'}
const incoming=['funding','capital','sale']
const fundPayments=['principal','distribution']
export const stages=kind=>kind==='case'
  ?{review:'Under review',accepted:'Accepted',revisit:'Needs work',closed:'Archived'}
  :{proposed:'Proposed',committed:'Committed',settled:incoming.includes(kind)?'Received':'Paid',closed:'Cancelled or void'}
export const dateToday=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Australia/Brisbane'}).format(new Date())

export function cents(value){
  const s=String(value).trim()
  if(!/^\d+(\.\d{1,2})?$/.test(s))throw new RangeError('Enter a positive dollar amount with up to two decimal places.')
  const [d,f='']=s.split('.')
  const n=Number(d+f.padEnd(2,'0'))
  if(!Number.isSafeInteger(n)||n<=0)throw new RangeError('Check the amount. Use positive Australian dollars.')
  return n
}

function text(value,limit,caption){
  if(typeof value!=='string'||!value.trim()||value.length>limit)throw new Error('Check the '+caption+'.')
  return value.trim()
}
function checked(line,today){
  const {kind,stage,scope,date,amount}=line
  if(!Object.hasOwn(kinds,kind)||!Object.hasOwn(scopes,scope)||!Object.hasOwn(stages(kind),stage))
    throw new Error('Choose a valid type, stage and work area.')
  if(!/^\d{4}-\d\d-\d\d$/.test(date)||!Number.isFinite(Date.parse(date))||
     new Date(date).toISOString().slice(0,10)!==date||date>today)
    throw new Error('Use the date of the decision or payment, up to today in Brisbane.')
  if(!Number.isSafeInteger(amount)||(kind==='case'?amount!==0:amount<=0))throw new Error('Invalid amount for this record.')
  return {id:text(line.id,90,'record ID'),kind,stage,scope,date,amount,
    label:text(line.label,96,'name or purpose'),source:text(line.source,240,'evidence reference')}
}

// A duplicate payment reference can represent separate instalments. Reject
// matching transactions even if the same receipt is classified two ways.
export function validate(rows,today=dateToday()){
  if(!Array.isArray(rows))throw new Error('Invalid register.')
  const ids=new Set(),active=new Set()
  let gross=0
  const items=rows.map(item=>{
    const r=checked(item,today)
    if(ids.has(r.id))throw new Error('Duplicate record ID.')
    ids.add(r.id)
    if(r.stage==='closed')return r
    const key=JSON.stringify(r.stage==='settled'
      ?[r.stage,incoming.includes(r.kind),r.date,r.amount,r.source.toLowerCase()]
      :[r.kind,r.date,r.amount,r.label.toLowerCase(),r.source.toLowerCase()])
    if(active.has(key))throw new Error('This entry matches an existing record. Edit the existing line or use a distinct payment reference.')
    active.add(key)
    gross+=r.amount
    if(!Number.isSafeInteger(gross))throw new Error('The total is too large to record accurately in cents.')
    return r
  })
  return items
}

export function saveRecord(rows,record,carryId,today=dateToday()){
  const previous=rows.find(r=>r.id===record.id)
  const next=previous?rows.map(r=>r===previous?record:r):[...rows,record]
  // Preserve any unpaid portion as a separate open line. The receipt replaces
  // the original entry, so it cannot appear in the pipeline as well as cash.
  if(carryId){
    if(!previous||!['proposed','committed'].includes(previous.stage)||record.stage!=='settled'||
      previous.kind!==record.kind||previous.amount<=record.amount)
      throw new Error('Only part of an open amount can be carried forward.')
    next.push({...previous,id:carryId,amount:previous.amount-record.amount})
  }
  return validate(next,today)
}

export function totals(rows){
  const sum=(keys,stage='settled',area)=>rows.reduce((n,r)=>n+
    (keys.includes(r.kind)&&stage===r.stage&&(!area||area===r.scope)?r.amount:0),0)
  const funding=['funding','capital']
  const receipts=sum(incoming),spending=sum(['cost']),paid=sum(fundPayments)
  const invested=sum(['capital']),repaid=sum(['principal'])
  const checks=rows.filter(r=>r.kind==='case'&&r.stage!=='closed')
  return {
    receipts,spending,paid,balance:receipts-spending-paid,
    requested:sum(funding,'proposed'),committed:sum(funding,'committed'),funded:sum(funding),
    sales:sum(['sale']),due:sum(['cost'],'committed'),
    invested,repaid,outstanding:invested-repaid,distribution:sum(['distribution']),
    proposed:sum(fundPayments,'proposed'),approved:sum(fundPayments,'committed'),
    proof:sum(['cost'],'settled','proof'),
    checks:checks.length,accepted:checks.filter(r=>r.stage==='accepted').length,
    settled:rows.filter(r=>r.stage==='settled').length
  }
}

export function csv(rows){
  // Keep free text literal in spreadsheets. Cash is zero on all open lines.
  const quote=value=>'"'+String(value).replace(/^(?=[\s\uFEFF]*[+\-=@])/,"'").replaceAll('"','""')+'"'
  const head=['Record','Status date','Work area','Type','Stage','Name or purpose','Amount AUD','Cash in AUD','Cash out AUD','Evidence reference']
  return [head.join(','),...rows.map(r=>{
    const cash=r.stage==='settled',credit=incoming.includes(r.kind)
    return [quote(r.id),r.date,quote(scopes[r.scope]),quote(kinds[r.kind]),quote(stages(r.kind)[r.stage]),quote(r.label),
      r.kind==='case'?'':(r.amount/100).toFixed(2),
      cash&&credit?(r.amount/100).toFixed(2):'0.00',cash&&!credit?(r.amount/100).toFixed(2):'0.00',quote(r.source)].join(',')
  })].join('\r\n')
}
