/* Gumpi crews. Months are inclusive. Build totals and recurrent staffing stay separate.
   Imported fields are treated as data. A restore validates the whole draft before use. */
(function (root) {
  'use strict';
  const incomeLabels = {
    wages: 'Resident employment costs',
    earnings: 'Island earnings kept here',
    outside: 'Payments leaving the island',
    other: 'Other traced costs'
  };
  const textFields = ['role', 'legacy', 'basis'];
  const numberFields = ['people', 'local', 'hours', 'start', 'end'];
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  const record = x => x && typeof x === 'object' && !Array.isArray(x);
  const finite = n => Number.isFinite(n) && Math.abs(n) <= Number.MAX_SAFE_INTEGER;
  const all = (...x) => x.every(finite);
  const blank = kind => ({kind,role:'',legacy:'',basis:'',people:'',local:'',hours:'',start:'',end:''});
  const shape = () => ({version:1,rows:[],fullTimeHours:'',income:{wages:'',earnings:'',outside:'',other:''}});
  const fmt = n => n.toLocaleString('en-AU',{maximumFractionDigits:2});
  const money = n => n.toLocaleString('en-AU',{style:'currency',currency:'AUD',maximumFractionDigits:2});
  const whole = key => ['people','local','start','end'].includes(key);
  const lower = key => ['start','end','fullTimeHours'].includes(key) ? 1 : 0;
  function numeric(raw,key) {
    if ((typeof raw !== 'string' && typeof raw !== 'number') ||
        (typeof raw === 'string' && !/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(raw.trim()))) return null;
    const n=Number(raw);
    if (!finite(n) || n < lower(key) || (whole(key) && !Number.isSafeInteger(n))) return null;
    if ((key==='hours'||key==='fullTimeHours') && n>744) return null;
    if (own(incomeLabels,key) && !finite(n*100)) return null;
    return n;
  }
  function readRow(row) {
    const ongoing=row.kind==='ongoing', errors=[];
    const [people,local,hours,start,end] = numberFields.map(key=>numeric(row[key],key));
    if (all(local,people) && local>people) errors.push('Resident positions exceed the crew size.');
    if (!ongoing && all(start,end) && start>end) errors.push('The last month precedes the start.');
    const span=ongoing?1:all(start,end) && end>=start?end-start+1:null;
    const paid=all(span,hours,people)?span*hours*people:null;
    const resident=all(span,hours,people,local) && local<=people?span*hours*local:null;
    if ((paid!==null && !finite(paid)) || (resident!==null && !finite(resident))) errors.push('Check the size of this entry.');
    return {ongoing,people,local,hours,start,end,span,paid:finite(paid)?paid:null,resident:finite(resident)?resident:null,errors};
  }
  function checked(raw){
    if (!record(raw)) throw Error('Expected a crew record.');
    const state=shape();
    if (!Object.keys(raw).length) return state;
    if (raw.version!==1 || !Array.isArray(raw.rows) || raw.rows.length>500 || !record(raw.income)) throw Error('Unknown or oversized crew record.');
    const number=(v,key)=>{
      if (v==='') return '';
      if (numeric(v,key)===null) throw Error('Check the crew field '+key+'.');
      return String(v).trim();
    };
    state.fullTimeHours=number(raw.fullTimeHours,'fullTimeHours');
    for(const key of Object.keys(incomeLabels)) state.income[key]=number(raw.income[key],key);
    state.rows=raw.rows.map(item=>{
      if (!record(item) || !['build','ongoing'].includes(item.kind)) throw Error('Unknown crew type.');
      const row=blank(item.kind);
      for(const key of textFields){
        if(typeof item[key]!=='string'||item[key].length>500) throw Error('Check the crew description.');
        row[key]=item[key];
      }
      for(const key of numberFields) row[key]=number(item[key],key);
      if (row.kind==='ongoing' && (row.start!==''||row.end!=='')) throw Error('Ongoing posts should use monthly hours.');
      const errors=readRow(row).errors;
      if (errors.length) throw Error(errors.join(' '));
      return row;
    });
    return state;
  }
  function sum(rows,key) {
    if (!rows.length || !rows.every(r=>finite(r[key]))) return null;
    const total=rows.reduce((n,r)=>n+r[key],0);
    return finite(total)?total:null;
  }
  function tally(state) {
    const rows=state.rows.map(readRow), build=rows.filter(r=>!r.ongoing), run=rows.filter(r=>r.ongoing);
    let peak=null, month=null;
    if (build.length && build.every(r=>all(r.people,r.span))){
      const steps=new Map();
      function add(m,n){steps.set(m,(steps.get(m)||0)+n)}
      for(const r of build){add(r.start,r.people);add(r.end+1,-r.people)}
      let n=0;
      for(const m of [...steps.keys()].sort((a,b)=>a-b)){
        n+=steps.get(m);
        if(peak===null||n>peak){peak=n;month=m}
      }
      if (!finite(peak)) peak=month=null;
    }
    const norm=numeric(state.fullTimeHours,'fullTimeHours'), ongoing=sum(run,'paid'), resident=sum(run,'resident');
    return {rows, peak, month, build:build.length, run:run.length, paid:sum(build,'paid'), local:sum(build,'resident'),
      positions:sum(run,'people'),ongoing,resident,fte:all(ongoing,norm)?ongoing/norm:null,
      localFte:all(resident,norm)?resident/norm:null};
  }
  function allocation(input,bid) {
    const vals=Object.keys(incomeLabels).map(k=>numeric(input[k],k));
    const cents=vals.map(n=>finite(n)?Math.round(n*100):null);
    const traced=all(cents[0],cents[1]) && finite(cents[0]+cents[1])?(cents[0]+cents[1])/100:null;
    const priced=bid && bid.count>0 && bid.priced===bid.count && finite(bid.subtotal);
    const left=priced&&all(...cents)?Math.round(bid.subtotal*100)-cents.reduce((a,b)=>a+b,0):null;
    return {traced,priced,delta:finite(left)?left/100:null};
  }
  if (typeof module!=='undefined' && module.exports) module.exports={shape,blank,checked,tally,allocation};
  if(!root) return;
  const doc=root.document, host=doc.getElementById('crew-lab');
  if(!host)return;
  let state=shape(), project=null, rowCards=[], summary, incomeSummary, normBlock, roster, actions, empty;
  function node(parent,tag,css,txt){
    const el=doc.createElement(tag);
    if(css)el.className=css;
    if(txt!==undefined)el.textContent=txt;
    parent.appendChild(el);
    return el;
  }
  const style=doc.createElement('style');
  style.textContent=`
#crew-lab{min-width:0;max-width:100%;overflow-wrap:anywhere;color:var(--ink)}
#crew-lab .cr-box{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:clamp(.85rem,2vw,1.35rem);margin:.85rem 0;min-width:0}
#crew-lab .cr-actions,#crew-lab .cr-header{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center}
#crew-lab .cr-header{justify-content:space-between;margin-bottom:.6rem}
#crew-lab .cr-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,135px),1fr));gap:.8rem;margin:.8rem 0}
#crew-lab .cr-wide{grid-template-columns:repeat(auto-fit,minmax(min(100%,225px),1fr))}
#crew-lab .cr-field{display:flex;flex-direction:column;justify-content:space-between;align-items:stretch;gap:.35rem;min-width:0;font-size:.89rem;line-height:1.32;color:var(--muted)}
#crew-lab .cr-input{display:block;width:100%;min-width:0;font:inherit;font-size:1rem;line-height:1.35;min-height:44px;border:1px solid var(--line);border-radius:7px;padding:.55rem .6rem;color:var(--ink);background:var(--bg)}
#crew-lab .cr-input:invalid{border-color:var(--gold)}
#crew-lab .cr-btn{font:inherit;font-size:.92rem;font-weight:700;min-height:44px;border:1px solid var(--aqua);border-radius:8px;background:var(--aqua);color:#092d2a;cursor:pointer;padding:.55rem .9rem}
#crew-lab .cr-secondary{background:transparent;color:var(--aqua)}
#crew-lab .cr-btn:hover{border-color:var(--gold);color:var(--gold);background:var(--bg)}
#crew-lab .cr-note{font-size:.92rem;line-height:1.52;color:var(--muted);margin:.5rem 0}
#crew-lab .cr-output{font-variant-numeric:tabular-nums;font-weight:650;color:var(--aqua)}
#crew-lab .cr-warn{color:var(--gold)}
#crew-lab .cr-number{display:block;font-size:clamp(1.12rem,2.5vw,1.48rem);font-weight:700;letter-spacing:-.02em;line-height:1.25}
#crew-lab .cr-metric{background:var(--bg);border-left:3px solid var(--aqua);padding:.85rem;min-width:0}
#crew-lab .cr-fold{display:block;cursor:pointer;color:var(--ink);font-weight:700}
#crew-lab .cr-fold:before{content:'+ ';color:var(--aqua)}
#crew-lab details[open]>.cr-fold:before{content:'− '}
#crew-lab [hidden]{display:none!important}
@media print{#crew-lab .cr-btn{display:none}#crew-lab .cr-box{break-inside:avoid}}
`;
  doc.head.appendChild(style);
  function button(parent,label,fn,secondary=false){
    const e=node(parent,'button','cr-btn'+(secondary?' cr-secondary':''),label);
    e.type='button';e.addEventListener('click',fn);return e;
  }
  function field(parent,target,key,label,example=''){
    const text=textFields.includes(key),wrap=node(parent,'label','cr-field');
    node(wrap,'span','',label);
    const e=node(wrap,'input','cr-input');
    e.type=text?'text':'number';
    if(text)e.maxLength=500;
    else{
      e.min=String(lower(key));e.step=whole(key)?'1':'any';
      e.inputMode=whole(key)?'numeric':'decimal';
      if(key==='hours'||key==='fullTimeHours')e.max='744';
    }
    e.placeholder=example;
    e.value=target[key];
    e.addEventListener('input',()=>{target[key]=e.value;change()});
    return e;
  }
  function change(){
    update();
    doc.dispatchEvent(new root.Event('crewinput'));
  }
  function paintRows(){
    roster.replaceChildren();
    rowCards=state.rows.map((row,i)=>{
      const run=row.kind==='ongoing',card=node(roster,'div','cr-box'),head=node(card,'div','cr-header');
      node(head,'strong','',(run?'Ongoing team ':'Build crew ')+(i+1));
      button(head,'Remove',()=>{
        state.rows.splice(i,1);paintRows();change();
        (rowCards[i]?.role||rowCards[i-1]?.role||actions.querySelector('button')).focus();
      },true).setAttribute('aria-label','Remove crew '+(i+1));
      const wide=node(card,'div','cr-grid cr-wide');
      const role=field(wide,row,'role','Role or work package',run?'e.g. Energy maintenance':'e.g. Hall assembly');
      field(wide,row,'legacy','Skill or asset kept here','e.g. Moulds and repair rights');
      field(wide,row,'basis','Roster source or date to check','e.g. Confirm with crew lead');
      const grid=node(card,'div','cr-grid');
      field(grid,row,'people','Paid positions');
      field(grid,row,'local','Of those, island residents');
      field(grid,row,'hours','Paid hours each per month');
      if(!run){field(grid,row,'start','First month');field(grid,row,'end','Last month')}
      const note=node(card,'p','cr-note');
      return {role,note};
    });
    actions.querySelectorAll('button').forEach(b=>b.disabled=state.rows.length>=500);
    empty.hidden=!!state.rows.length;
  }
  function metric(p,label,n,add=''){
    const d=node(p,'div','cr-metric');
    node(d,'span','cr-note',label);
    node(d,'strong','cr-output cr-number',finite(n)?fmt(n)+add:'Pending');
  }
  function compare(parent,label,rostered,quoted){
    if(!all(rostered,quoted)){
      node(parent,'p','cr-note',label+' comparison needs paid hours for every crew and package.');return;
    }
    const dif=rostered-quoted, matched=Math.abs(dif)<1e-7;
    node(parent,'p','cr-note'+(matched?'':' cr-warn'),label+' · '+fmt(rostered)+' rostered against '+fmt(quoted)+' priced. '+
      (matched?'Hours match.':fmt(Math.abs(dif))+(dif>0?' hours above the package total.':' hours still to assign.')));
  }
  function update(){
    const t=tally(state);
    t.rows.forEach((r,i)=>{
      const e=rowCards[i].note;
      e.className='cr-note '+(r.errors.length?'cr-warn':'cr-output');
      e.textContent=r.errors.length?r.errors.join(' '):r.paid===null?'Complete the hours and crew details.':
        fmt(r.paid)+' paid hours'+(r.resident===null?' · resident hours pending':' · '+fmt(r.resident)+' resident hours')+(r.ongoing?' each month':' across the build');
    });
    normBlock.hidden=!t.run;
    summary.replaceChildren();
    summary.hidden=!t.rows.length;
    if(t.build){
      node(summary,'strong','','During construction');
      const grid=node(summary,'div','cr-grid');
      metric(grid,'Peak paid positions',t.peak);
      metric(grid,'First month at peak',t.month);
      metric(grid,'Paid hours',t.paid);
      metric(grid,'Resident hours',t.local);
      compare(summary,'All build hours',t.paid,project?.hours);
      compare(summary,'Resident build hours',t.local,project?.localHours);
    }
    if(t.run){
      node(summary,'strong','','After opening');
      const grid=node(summary,'div','cr-grid');
      metric(grid,'Paid positions',t.positions);
      metric(grid,'Hours per month',t.ongoing);
      metric(grid,'Full-time equivalents',t.fte);
      metric(grid,'Resident equivalents',t.localFte);
      node(summary,'p','cr-note','Equivalents divide steady monthly hours by the entered full-time month. Count ongoing costs separately from construction.');
    }
    const a=allocation(state.income,project);
    incomeSummary.replaceChildren();
    if(a.traced!==null)node(incomeSummary,'p','cr-note cr-output','Resident employment costs and island earnings combined · '+money(a.traced));
    const text=!a.priced?'Pricing every package enables the reconciliation.':a.delta===null?'Complete all four allocations. Enter zero for a confirmed absence.':
      a.delta===0?'The allocation matches priced work.':money(Math.abs(a.delta))+(a.delta<0?' above the package subtotal. Check for double counting.':' of priced work still to trace.');
    node(incomeSummary,'p','cr-note'+(a.delta!==null&&a.delta!==0?' cr-warn':''),text);
  }
  function paint(){
    host.replaceChildren();
    node(host,'p','cr-note','Enter one row per crew with the same working pattern. Count both the first and last month. Start at month 1 and split a crew when shifts change. Count a shared worker once in any month.');
    roster=node(host,'div');
    empty=node(host,'p','cr-note','Add a construction crew or the people who will keep the terminal running.');
    actions=node(host,'div','cr-actions');
    for (const [kind,label] of [['build','+ Build crew'],['ongoing','+ Ongoing team']]){
      button(actions,label,()=>{
        if(state.rows.length>=500)return;
        state.rows.push(blank(kind));paintRows();change();rowCards[rowCards.length-1].role.focus();
      },kind==='ongoing');
    }
    normBlock=node(host,'div','cr-grid cr-wide');
    field(normBlock,state,'fullTimeHours','Paid hours in a full-time month');
    summary=node(host,'div','cr-box');
    summary.setAttribute('aria-live','polite');
    const details=node(host,'details','cr-box');
    node(details,'summary','cr-fold','Follow the construction payments');
    node(details,'p','cr-note','Trace the priced work in Australian dollars. Use payroll, invoices and ownership records. Split each payment once, including the island share of supplier earnings. Exclude unspent reserves from retained earnings.');
    const grid=node(details,'div','cr-grid cr-wide');
    for (const [key,label] of Object.entries(incomeLabels)) field(grid,state.income,key,label+' ($)');
    incomeSummary=node(details,'div');incomeSummary.setAttribute('aria-live','polite');
    paintRows();update();
  }
  root.crewInputs=()=>JSON.parse(JSON.stringify(state));
  root.crewRestore=raw=>{const restored=checked(raw);state=restored;paint();return root.crewInputs()};
  root.crewRefresh=bid=>{project=bid||null;update()};
  paint();
})(typeof window==='undefined'?null:window);
