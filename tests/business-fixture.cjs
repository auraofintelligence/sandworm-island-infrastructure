// Preserve arithmetic and timing checks for a fully specified historical
// scenario. None of these prices, percentages or operating hours are quotes.
const {model}=require('../public/business-model.js')
const illustration={sites:2,price:20,cost:16,metres:5000,fee:1800,support:900,rate:400,delay:0,
  burden:.25,overheadStart:13,overheadMonths:48,share:50,claims:0,reservePct:30,patientShare:0}
exports.model=opts=>model({...illustration,...opts})
