const statusFilter=document.querySelector('#filter'), dateFilter=document.querySelector('#date');
function showRecords(){
 let n=0;
 for (const r of document.querySelectorAll('.record')) {
 r.hidden=(statusFilter.value!=='All'&&statusFilter.value!==r.dataset.status)||(dateFilter.value!=='All dates'&&dateFilter.value!==r.dataset.date);
 if(!r.hidden)n++;
 }
 document.querySelector('#found').textContent=n?n+' records shown':'No matches. Try a different date or status.';
}
function jump(){const target=document.getElementById(location.hash.slice(1));if(target?.classList.contains('record')){statusFilter.selectedIndex=dateFilter.selectedIndex=0;showRecords();target.open=true;target.scrollIntoView()}}
statusFilter.onchange=dateFilter.onchange=showRecords;showRecords();window.addEventListener('hashchange',jump);jump();
const link=document.querySelector('a[download]');
function exportRows(){
 const columns=['Topic','Status','Finding','Source','URL','Still needed and method','Proposed lead and timing','Review date'];
 const rows=Array.from(document.querySelectorAll('.record:not([hidden])'),r=>{
  const s=r.querySelector('summary'),ps=r.querySelectorAll('p'),a=r.querySelector('a');
  return [Array.from(s.childNodes).filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim(),r.dataset.status,ps[0].textContent,a.textContent.replace(' ↗',''),a.href,ps[1].textContent,Array.from(ps[2].childNodes).map(n=>n.textContent).join(' '),r.dataset.date]
 });
 const csv=[columns,...rows].map(row=>row.map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\r\n');
 let a=document.createElement('a');
 a.download='Gumpi-evidence-'+rows.length+'.csv';
 a.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
link.addEventListener('click',e=>{e.preventDefault();exportRows()});
link.textContent='Export visible records ↓';
