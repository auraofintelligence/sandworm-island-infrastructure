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