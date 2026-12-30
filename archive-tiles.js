/* Remember only a local display preference, separately for each archive. */
(() => {
 const control = document.querySelector('[data-view-switch]');
 if (!control) return;
 const buttons = [...control.querySelectorAll('button[data-view]')];
 const key = 'okakita-view-' + control.dataset.viewSwitch;
 const valid = value => value === 'list' || value === 'tiles';
 function apply(view) {
   document.body.dataset.archiveView = view;
   buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.view === view)));
 }
 let view = 'tiles';
 try { const saved = localStorage.getItem(key); if(valid(saved)) view = saved; } catch (_) {}
 apply(view);
 for (const button of buttons) button.addEventListener('click', () => {
   const next = button.dataset.view;
   if(!valid(next)) return;
   apply(next);
   try { localStorage.setItem(key, next); } catch (_) {}
 });
 control.hidden = false;
})();
