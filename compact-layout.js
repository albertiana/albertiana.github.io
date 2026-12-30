/* Compact mobile homepage sections and expandable full bibliographic records. */
(() => {
 const phone=matchMedia('(max-width:760px)');
 const addToggle=(section, list, options)=>{
   if(!section||!list)return;
   list.id ||= options.id;
   const button=document.createElement('button');
   button.type='button';button.className='compact-toggle';
   button.setAttribute('aria-controls',list.id);
   let expanded=false;
   const caption=document.createElement('span');
   const icon=document.createElement('span');icon.className='compact-chevron';icon.setAttribute('aria-hidden','true');
   button.append(caption,icon);
   if(options.before)list.before(button);else list.after(button);
   const update=()=>{
     const compact=phone.matches&&!expanded;
     section.classList.toggle('is-compact-section',compact);
     button.hidden=!phone.matches;
     button.setAttribute('aria-expanded',String(!compact));
     caption.textContent=compact?options.open:options.close;
   };
   button.addEventListener('click',()=>{expanded=!expanded;update();if(!expanded)button.scrollIntoView({block:'nearest'})});
   phone.addEventListener?.('change',update);
   update();
 };
 const news=document.querySelector('#news'),newsList=news?.querySelector('.lab-news-list');
 if(news&&newsList){
   const summaries=document.createElement('ul');summaries.className='compact-news-summary';
   for(const item of newsList.children){
     if(item.hidden)continue;
     const date=item.querySelector('time'),title=item.querySelector('h3');
     if(!date||!title)continue;
     const row=document.createElement('li'),d=document.createElement('span'),t=document.createElement('span');
     d.className='compact-news-date';t.className='compact-news-title';
     d.textContent=date.textContent.replace(/（[月火水木金土日]）/g,'').replace(/\s*(刊行|発行)$/,'').replace(/\s*〜\s*/g,'〜').trim();
     t.textContent=title.textContent.replace(/↗/g,'').trim();
     row.append(d,t);summaries.append(row);
   }
   newsList.before(summaries);
   addToggle(news,newsList,{id:'news-full-list',open:'詳しいお知らせを表示',close:'お知らせを閉じる',before:true});
 }
 addToggle(document.querySelector('#publications'),document.querySelector('#publications .pub-list'),{id:'home-publications-list',open:'すべて表示',close:'表示を閉じる'});
 addToggle(document.querySelector('#notes'),document.querySelector('#notes .journal-entries'),{id:'home-notes-list',open:'すべて表示',close:'表示を閉じる'});

 // A tap on the card's photograph, excerpt or background opens its real link.
 for(const card of document.querySelectorAll('#notes .journal-entry,#publications .pub,.lab-journal-archive .entry')){
   card.addEventListener('click',event=>{
     if(card.matches('.entry')&&document.body.dataset.archiveView!=='tiles')return;
     if(event.target.closest('a,button,input,select')||String(getSelection()).trim())return;
     card.querySelector('a[href]')?.click();
   });
 }
 if(document.body.classList.contains('lab-journal-archive')){
   const adjust=content=>{
     if(document.body.dataset.archiveView!=='tiles')return;
     const h=content.querySelector('h2'),p=content.querySelector('p');
     if(!h||!p||!content.clientHeight||getComputedStyle(p).display==='none')return;
     const line=parseFloat(getComputedStyle(p).lineHeight)||24;
     const space=content.clientHeight-h.offsetHeight-parseFloat(getComputedStyle(h).marginBottom||0);
     const cap=phone.matches?6:10;
     content.style.setProperty('--excerpt-lines',String(Math.max(1,Math.min(cap,Math.floor((space-2)/line)))));
   };
   if('ResizeObserver' in window){
     const observer=new ResizeObserver(entries=>entries.forEach(e=>adjust(e.target)));
     document.querySelectorAll('.entry>.content').forEach(c=>observer.observe(c));
   }
 }
 if(document.body.classList.contains('lab-publications')){
   const works=[...document.querySelectorAll('.work')];
   for(const work of works){
     const content=work.querySelector(':scope > div');
     if(!content)continue;
     const button=document.createElement('button');
     button.type='button';button.className='work-expand';
     const label=document.createElement('span'),icon=document.createElement('span');
     icon.setAttribute('aria-hidden','true');icon.className='compact-chevron';
     button.append(label,icon);
     const actions=document.createElement('div');
     actions.className='work-quick-actions';
     actions.append(button);
     const pdfs=[...content.querySelectorAll('.refs a[href]')].filter(a=>/\.pdf$/i.test(new URL(a.href,location.href).pathname));
     const source=pdfs.find(a=>new URL(a.href,location.href).origin===location.origin)||pdfs[0];
     if(source){
       const pdf=source.cloneNode(true);
       pdf.classList.add('work-quick-pdf');
       pdf.textContent='PDF';
       pdf.setAttribute('aria-label', 'PDFを開く：'+(content.querySelector('h3')?.textContent.trim()||'著作'));
       if(new URL(source.href,location.href).origin!==location.origin){
         const arrow=document.createElement('span');
         arrow.className='external-arrow';arrow.setAttribute('aria-hidden','true');arrow.textContent='↗';
         pdf.append(' ',arrow);
       }
       actions.append(pdf);
     }
     content.append(actions);
     const apply=(expanded)=>{
       work.classList.toggle('is-expanded',expanded);
       button.setAttribute('aria-expanded',String(expanded));
       label.textContent=expanded?'閉じる':'書誌情報を表示';
     };
     apply(false);
     button.addEventListener('click',()=>apply(!work.classList.contains('is-expanded')));
     work.classList.add('can-expand');
   }
   const openHash=()=>{
     const id=location.hash.slice(1);
     const work=document.getElementById(id);
     if(work?.matches('.work.can-expand')&&!work.classList.contains('is-expanded')){
       work.querySelector('.work-expand')?.click();
     }
   };
   openHash();addEventListener('hashchange',openHash);
 }
})();
