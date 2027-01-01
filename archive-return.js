/* A search return control only where the long archives have filters. */
(() => {
 const target = document.querySelector('.lab-journal-archive .filters,.lab-publications .filter');
 if (!target) return;
 target.classList.add('archive-search-target');
 target.tabIndex = -1;
 const footer = document.querySelector('.site-footer');
 const control = document.createElement('button');
 control.type = 'button';
 control.className = 'archive-search-return';
 control.setAttribute('aria-label','検索欄へ戻る');
 control.innerHTML = '<span class="archive-search-return-arrow" aria-hidden="true">↑</span><span class="archive-search-return-label">検索へ</span>';
 control.hidden = true;
 document.body.append(control);
 let frame = 0;
 const update = () => {
   frame = 0;
   const height = window.visualViewport?.height || window.innerHeight;
   control.hidden = target.getBoundingClientRect().bottom > -16;
   const lift = footer ? Math.max(0, Math.min(height * .45,height - footer.getBoundingClientRect().top)) : 0;
   control.style.setProperty('--archive-return-lift', lift + 'px');
 };
 const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
 for (const event of ['scroll','resize','pageshow','load']) window.addEventListener(event,schedule,{passive:true});
 window.visualViewport?.addEventListener('resize',schedule,{passive:true});
 if ('ResizeObserver' in window) {
   const observer = new ResizeObserver(schedule);
   observer.observe(target);
   if (footer) observer.observe(footer);
   const main = document.querySelector('main');
   if (main) observer.observe(main);
 }
 control.addEventListener('click', () => {
   // No hash change: preserve search terms, category, year, list/tile and
   // a linked bibliography's identity. Avoid opening the phone keyboard.
   target.focus({preventScroll:true});
   const far = Math.abs(target.getBoundingClientRect().top) > window.innerHeight * 2;
   target.scrollIntoView({block:'start',behavior:far || matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 });
 schedule();
})();
