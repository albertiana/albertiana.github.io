/* Progressive enhancement: desktop and no-JS show every section as before. */
(() => {
  const phone = matchMedia('(max-width: 699px)');
  const cards = [];
  for (const section of document.querySelectorAll('.research-story[id],#current-research')) {
    const grant = section.id === 'current-research';
    const heading = section.querySelector(grant ? ':scope > .bilingual-heading' : ':scope > .story-heading');
    const note = grant ? section.querySelector(':scope > .grant-note') : null;
    if (!heading) continue;
    const parts = [...section.children].filter(el => grant ? el.matches(".grant-list, .grant-source") : el !== heading);
    if (!parts.length) continue;
    parts.forEach((el,i) => { if (!el.id) el.id = section.id + '-detail-' + (i+1); });
    const title = heading.querySelector('h2')?.textContent.trim() || '';
    const makeButton = (bottom) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'phone-research-fold' + (bottom ? ' phone-research-fold-end' : '');
      btn.hidden = true;
      btn.setAttribute('aria-controls', parts.map(el=>el.id).join(' '));
      const label = document.createElement('span');
      const marker = document.createElement('span');
      marker.className = 'phone-research-fold-mark';
      marker.setAttribute('aria-hidden','true');
      btn.append(label,marker);
      return {btn,label,marker};
    };
    const top = makeButton(false), bottom = makeButton(true);
    (note || heading).after(top.btn);
    section.append(bottom.btn);
    const card = {section,parts,top,bottom,expanded:false,grant,title};
    cards.push(card);
    function toggle(fromBottom) {
      if (!phone.matches) return;
      card.expanded = !card.expanded;
      render(card);
      if (!card.expanded && (fromBottom || section.getBoundingClientRect().top < 0)) {
        top.btn.focus({preventScroll:true});
        section.scrollIntoView({block:'start'});
      }
    }
    top.btn.addEventListener('click',()=>toggle(false));
    bottom.btn.addEventListener('click',()=>toggle(true));
  }
  function render(card) {
    const narrow = phone.matches;
    const expanded = !narrow || card.expanded;
    card.section.classList.toggle('phone-research-collapsed',narrow && !expanded);
    for (const part of card.parts) part.hidden = narrow && !expanded;
    card.top.btn.hidden = !narrow;
    card.bottom.btn.hidden = !narrow || !expanded;
    for (const control of [card.top,card.bottom]) {
      control.btn.setAttribute('aria-expanded',String(expanded));
      const caption = expanded ? '閉じる' : card.grant ? '研究課題の一覧を表示' : '詳しく読む';
      control.label.textContent = caption;
      control.marker.textContent = expanded ? '−' : '＋';
      control.btn.setAttribute('aria-label', card.title + '：' + caption);
    }
  }
  function findCard(target) {
    return target && cards.find(card => card.section === target || card.section.contains(target));
  }
  function revealHash(scroll) {
    if (!phone.matches || !location.hash) return;
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    const target = document.getElementById(id);
    const card = findCard(target);
    if (card) {
      card.expanded = true;
      render(card);
      if (scroll) requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));
    }
  }
  const sync = () => { cards.forEach(render); revealHash(false); };
  sync();
  // Open the chosen theme synchronously before the browser's native anchor jump.
  document.getElementById('page-toc')?.addEventListener('click',event=>{
    const link = event.target.closest('a[href^="#"]');
    if (!link || !phone.matches) return;
    const card = findCard(document.getElementById(link.hash.slice(1)));
    if (card) { card.expanded=true; render(card); }
  });
  window.addEventListener('hashchange',()=>revealHash(true));
  window.addEventListener('pageshow',()=>revealHash(false));
  phone.addEventListener?.('change',sync);
  if (!phone.addEventListener) phone.addListener(sync);
  revealHash(true);
})();
