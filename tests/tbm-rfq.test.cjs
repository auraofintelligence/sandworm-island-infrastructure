const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {schedule}=require('../scripts/tbm-rfq.mjs')
const {packages}=require('../public/business-pricing.js')
test('Supplier schedule is blank, itemised and matches every worksheet trade',()=>{
 const csv=fs.readFileSync(require.resolve('../public/tbm-rfq.csv'),'utf8').replaceAll('\r\n','\n')
 assert.equal(csv,schedule().replaceAll('\r\n','\n'))
 const lines=csv.trimEnd().split('\n').slice(1)
 assert.equal(lines.length,packages.flatMap(s=>s[2]).length)
 for(const line of lines){
  const fields=line.slice(1,-1).split('","')
  assert.equal(fields.length,22)
  assert.ok(fields[3].length>60)
  assert.deepEqual(fields.slice(9),Array(13).fill(''))
 }
})
