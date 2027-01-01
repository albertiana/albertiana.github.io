/* Phone-only disclosure; desktop and non-JS readers always see the detail. */
(() => {
 const media=matchMedia('(max-width:699px)');
 const entries=[...document.querySelectorAll('[data-phone-fold]')].map(section=>{
  const content=section.querySelector('.phone-fold-content');if(!content)return null;
  const make=(bottom)=>{
   const button=document.createElement('button');button.type='button';button.className='phone-detail-toggle'+(bottom?' phone-detail-toggle-end':'');
   button.hidden=true;button.setAttribute('aria-controls',content.id);
   const label=document.createElement('span'),mark=document.createElement('span');mark.className='phone-detail-toggle-mark';mark.setAttribute('aria-hidden','true');
   button.append(label,mark);return {button,label,mark};
  };
  const top=make(false),end=make(true);content.before(top.button);content.after(end.button);
  const item={section,content,top,end,open:false};
  const toggle=(bottom)=>{item.open=!item.open;render(item);if(!item.open&&bottom){top.button.focus({preventScroll:true});top.button.scrollIntoView({block:'center'});}};
  top.button.addEventListener('click',()=>toggle(false));end.button.addEventListener('click',()=>toggle(true));return item;
 }).filter(Boolean);
 function render(item){
  const narrow=media.matches,open=!narrow||item.open;
  item.content.hidden=narrow&&!open;
  item.top.button.hidden=!narrow;item.end.button.hidden=!narrow||!open;
  for(const c of [item.top,item.end]){c.button.setAttribute('aria-expanded',String(open));c.label.textContent=open?item.section.dataset.foldClose:item.section.dataset.foldLabel;c.mark.textContent=open?'−':'＋';}
 }
 function sync(){entries.forEach(render);reveal();}
 function reveal(){let id;try{id=decodeURIComponent(location.hash.slice(1))}catch{return;}const target=id&&document.getElementById(id);for(const e of entries){if(target&&(target===e.content||e.content.contains(target))){e.open=true;render(e);}}}
 sync();media.addEventListener?.('change',sync);window.addEventListener('hashchange',reveal);window.addEventListener('pageshow',sync);
})();
