// Show the unobtrusive return control only below the in-page contents.
(() => {
 const toc=document.getElementById('page-toc');
 const control=document.querySelector('.toc-return');
 const footer=document.querySelector('.site-footer');
 if(!toc||!control)return;
 const hero=document.querySelector('.research-hero,.teaching-hero,.student-hero');
 const intro=hero?.querySelector(':scope > div');
 if(intro&&toc.tagName==='NAV'){
  const home=document.createComment('page-toc desktop position');
  toc.before(home);
  const phone=matchMedia('(max-width:699px)');
  const relocate=()=>{
   if(phone.matches){
    const after=intro.querySelector('.research-lead,.teaching-lead')||intro.querySelector('.bilingual-heading');
    after?.after(toc);toc.classList.add('phone-toc');
   }else{
    home.after(toc);toc.classList.remove('phone-toc');
   }
  };
  relocate();phone.addEventListener?.('change',relocate);
 }

 let frame=0;
 const update=()=>{
  frame=0;
  const viewportHeight=window.visualViewport?.height||window.innerHeight;
  // Do not cover footer links. In the footer, the original top link remains.
  const footerClear=!footer||footer.getBoundingClientRect().top>viewportHeight-110;
  const shouldShow=toc.getBoundingClientRect().bottom < -12 && footerClear;
  if(control.hidden===shouldShow)control.hidden=!shouldShow;
 };
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(update)};
 window.addEventListener('scroll',schedule,{passive:true});
 window.addEventListener('resize',schedule,{passive:true});
 window.addEventListener('pageshow',schedule);
 window.addEventListener('load',schedule);
 window.visualViewport?.addEventListener('resize',schedule,{passive:true});
 if('ResizeObserver' in window){
  const observer=new ResizeObserver(schedule);
  observer.observe(toc);
  const main=document.getElementById('main');
  if(main)observer.observe(main);
 }
 // Native fragment links preserve history and keyboard navigation.
 control.addEventListener('click',()=>{
  if(toc.tagName==="DETAILS")toc.open=true;
  toc.focus({preventScroll:true});
 });
 schedule();
})();
