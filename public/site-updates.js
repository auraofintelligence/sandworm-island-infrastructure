// A passive notice. Leave simulations, unsaved layouts and forms running.
(() => {
  if (document.getElementById('site-updates')) return;
  const article = document.querySelector('header.mast') || document.querySelector('nav[aria-label="Business plan"]')?.closest('header');
  const centre = document.querySelector('#centreTitle')?.closest('main');
  const link = document.createElement('a');
  const reminder = 'Changes can arrive at any time. Refresh regularly to see the latest version.';
  link.href = 'updates.html';
  link.title = reminder;
  if (article || centre) {
    // Put this in the document flow, outside the sticky bar and journey player.
    const note = document.createElement('div');
    note.id = 'site-updates';
    note.className = 'wrap';
    note.style.cssText = 'margin:0 auto;padding-top:.65rem;color:var(--muted,var(--dim));font-size:.86rem;line-height:1.45';
    link.textContent = 'Update log';
    link.style.cssText = 'font-weight:650;color:var(--aqua,var(--mint,var(--accent)));text-decoration:underline;text-underline-offset:.2em';
    note.append(link, '  ·  ', reminder);
    if (typeof window!=='undefined' && (centre || document.querySelector('.hero .quick-tour'))) {
      // Keep the badge on entry pages. No requests from technical simulations.
      import('./register-model.js').then(async({historyData,preferences,batches})=>{
        const {history}=await historyData(),prefs=preferences();
        const alerts=batches(history,prefs.limit).events.filter(h=>h.at>prefs.seen);
        if(alerts.length)link.textContent=alerts.some(e=>e.system)?'System update ↗':'New update ↗'
      }).catch(()=>{})
    }
    if (centre) centre.prepend(note);
    else (document.querySelector('.hero .project-start') || document.querySelector('.hero .quick-tour') || article).after(note);
    return;
  }

  // Use the existing project links, never a floating button over 3D controls.
  const licence = document.querySelector('a[rel="license"]');
  if (!licence) return;
  link.id = 'site-updates';
  link.target = '_blank';
  link.rel = 'noopener';
  link.style.cssText = 'margin-inline-start:.65em;white-space:nowrap';
  link.textContent = 'Updates ↗';
  link.setAttribute('aria-label', 'Update log (opens in a new tab). ' + reminder);
  licence.after(link);
  if (licence.parentElement.matches('p, aside, footer')) link.after(' · Refresh regularly');
})();
