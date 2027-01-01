/* Compact mobile homepage sections and expandable full bibliographic records. */
(() => {
 const phone=matchMedia('(max-width:760px)');
 // Keep short Japanese words intact in title cards at all viewport widths.
 // Work on rendered text only: the GitHub editor retains plain title strings.
 const titleWords=/ノーベル賞|受賞|スピーチ|現代建築|ルネサンス建築|建築史|建築論|[\p{Script=Katakana}ー]{3,}/gu;
 const titleSegmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('ja',{granularity:'word'}):null;
 const partsFor=value=>{
   const parts=[];
   const segment=(text,base)=>{
     if(!titleSegmenter)return;
     for(const chunk of titleSegmenter.segment(text)){
       if(chunk.isWordLike&&/[\p{Script=Han}\p{Script=Katakana}\p{Script=Hiragana}]/u.test(chunk.segment)&&chunk.segment.length>=2&&chunk.segment.length<=8)
         parts.push({text:chunk.segment,index:base+chunk.index});
     }
   };
   let end=0;
   for(const m of value.matchAll(titleWords)){
     segment(value.slice(end,m.index),end);
     if(m[0].length<=8)parts.push({text:m[0],index:m.index});else segment(m[0],m.index);
     end=m.index+m[0].length;
   }
   segment(value.slice(end),end);
   return parts;
 };
 for(const title of document.querySelectorAll('#notes .journal-entry>a,.lab-journal-archive .entry h2 a,#publications .pub h3 a,.lab-publications .work h3')){
   const nodes=[],walker=document.createTreeWalker(title,NodeFilter.SHOW_TEXT);
   while(walker.nextNode()){
     const node=walker.currentNode;
     if(!node.parentElement.closest('.keep-tail,.ja-nowrap,.title-word'))nodes.push(node);
   }
   for(const node of nodes){
     const matches=partsFor(node.data);
     if(!matches.length)continue;
     const fragment=document.createDocumentFragment();let offset=0;
     for(const m of matches){
       fragment.append(node.data.slice(offset,m.index));
       const span=document.createElement('span');span.className='title-word keep-tail';span.textContent=m.text;
       fragment.append(span);offset=m.index+m.text.length;
     }
     fragment.append(node.data.slice(offset));node.replaceWith(fragment);
   }
 }

 const addToggle=(section, list, options)=>{
   if(!section||!list)return;
   list.id ||= options.id;
   const button=document.createElement('button');
   button.type='button';button.className='compact-toggle';
   button.setAttribute('aria-controls',list.id);
   const media=options.media||phone;
   let expanded=false;
   const caption=document.createElement('span');
   const icon=document.createElement('span');icon.className='compact-chevron';icon.setAttribute('aria-hidden','true');
   button.append(caption,icon);
   if(options.before)list.before(button);else list.after(button);
   const update=()=>{
     const compact=media.matches&&!expanded;
     section.classList.toggle('is-compact-section',compact);
     button.hidden=!media.matches;
     button.setAttribute('aria-expanded',String(!compact));
     caption.textContent=compact?options.open:options.close;
   };
   button.addEventListener('click',()=>{expanded=!expanded;update();if(!expanded)button.scrollIntoView({block:'nearest'})});
   media.addEventListener?.('change',update);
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
     const when=item.querySelector('.news-when'),room=item.querySelector('.news-room');
     if(when&&room){
       const details=document.createElement('small');
       details.className='compact-news-meta';
       details.textContent=when.textContent+' ／ '+room.textContent;
       details.style.cssText='display:block;font-weight:500;font-size:11px;color:#276c53;margin-top:2px';
       t.append(details);
     }
     row.append(d,t);summaries.append(row);
   }
   newsList.before(summaries);
   addToggle(news,newsList,{id:'news-full-list',open:'詳しいお知らせを表示',close:'お知らせを閉じる',before:true});
 }
 addToggle(document.querySelector('#research'),document.querySelector('#research .research'),{id:'home-research-themes',open:'研究の5つのテーマ',close:'研究の5つのテーマを閉じる',before:true,media:matchMedia('(max-width:699px)')});
 addToggle(document.querySelector('#publications'),document.querySelector('#publications .pub-list'),{id:'home-publications-list',open:'すべて表示',close:'表示を閉じる'});
 addToggle(document.querySelector('#notes'),document.querySelector('#notes .journal-entries'),{id:'home-notes-list',open:'すべて表示',close:'表示を閉じる'});

 // On narrow publication cards, retain as many complete lines of bibliographic
 // metadata as fit after the title, without taking space from the title.
 const layoutPhone=matchMedia('(max-width:699px)');
 const fitBiblio=card=>{
   const detail=card.querySelector(card.matches('.pub')?'p':'.detail');
   if(!detail)return;
   if(!layoutPhone.matches||card.classList.contains('is-expanded')||
      (card.matches('.work')&&document.body.dataset.archiveView!=='tiles')){
      detail.style.removeProperty('--phone-biblio-lines');return;
   }
   if(!card.getClientRects().length)return;
   const cardStyle=getComputedStyle(card),line=parseFloat(getComputedStyle(detail).lineHeight)||20;
   const button=card.querySelector('.work-expand');
   const bottom=button?button.getBoundingClientRect().top-7:card.getBoundingClientRect().bottom-parseFloat(cardStyle.paddingBottom);
   const space=bottom-detail.getBoundingClientRect().top;
   detail.style.setProperty('--phone-biblio-lines',String(Math.max(0,Math.min(2,Math.floor((space-.5)/line)))));
 };
 const observeBiblio=()=>{
   if(!('ResizeObserver'in window))return;
   const observer=new ResizeObserver(entries=>entries.forEach(e=>fitBiblio(e.target.closest('.pub,.work'))));
   for(const card of document.querySelectorAll('#publications .pub,.lab-publications .work')){
     observer.observe(card);const title=card.querySelector('h3');if(title)observer.observe(title);
   }
   layoutPhone.addEventListener?.('change',()=>document.querySelectorAll('#publications .pub,.lab-publications .work').forEach(fitBiblio));
 };
 window.addEventListener('load',observeBiblio,{once:true});
 // A tap on the card's photograph, excerpt or background opens its real link.
 for(const card of document.querySelectorAll('#notes .journal-entry,#publications .pub,.lab-journal-archive .entry')){
   card.addEventListener('click',event=>{
     if(card.matches('.entry')&&document.body.dataset.archiveView!=='tiles')return;
     if(event.target.closest('a,button,input,select')||String(getSelection()).trim())return;
     card.querySelector('a[href]')?.click();
   });
 }
 // On narrow journal tiles the title comes first. Give it the whole usable
 // surface if needed, then fill the remaining height with complete excerpt lines.
 const titleWidths=new WeakMap();
 const fitPhoneTitle=(card,title)=>{
   if(!phone.matches){
     title.style.removeProperty('--phone-title-lines');
     title.classList.remove('title-dense');
     card.style.removeProperty('--phone-photo-height');
     titleWidths.delete(card);
     return;
   }
   const width=card.getBoundingClientRect().width;
   if(titleWidths.get(card)!==width){
     title.classList.remove('title-dense');
     card.style.removeProperty('--phone-photo-height');
     titleWidths.set(card,width);
   }
   const fit=()=>{
     const style=getComputedStyle(title),line=parseFloat(style.lineHeight)||24;
     const bottom=card.getBoundingClientRect().bottom-parseFloat(getComputedStyle(card).paddingBottom);
     const gap=card.matches('.entry')?parseFloat(style.marginBottom)||0:parseFloat(getComputedStyle(card).rowGap)||0;
     const available=bottom-title.getBoundingClientRect().top-gap;
     const rows=Math.max(1,Math.floor((available-2)/line));
     title.style.setProperty('--phone-title-lines',String(rows));
   };
   fit();
   // Only the exceptionally long entries in a paired archive use a slightly
   // tighter title and, when necessary, a little less photographic height.
   if(card.matches('.entry')&&width<205&&title.scrollHeight>title.clientHeight+2){
     if(!title.classList.contains('title-dense')){
       title.classList.add('title-dense');
       fit();
     }
     if(card.querySelector('.journal-tile-image')&&title.scrollHeight>title.clientHeight+2){
       card.style.setProperty('--phone-photo-height','44px');
       fit();
     }
   }
 };
 // Fit an integral number of lines in the remaining space of home cards.
 if('ResizeObserver' in window){
   const adjustHome=card=>{
     const p=card.querySelector('.home-note-excerpt'),title=card.querySelector(':scope > a');
     if(!p||!title||!card.getClientRects().length)return;
     fitPhoneTitle(card,title);
     const line=parseFloat(getComputedStyle(p).lineHeight)||22;
     const available=card.getBoundingClientRect().bottom-parseFloat(getComputedStyle(card).paddingBottom)-p.getBoundingClientRect().top;
     const cap=card.querySelector('.journal-tile-image')?2:(phone.matches?6:8);
     p.style.setProperty('--home-excerpt-lines',String(Math.max(phone.matches?0:1,Math.min(cap,Math.floor((available-.5)/line)))));
   };
   const observer=new ResizeObserver(entries=>entries.forEach(e=>adjustHome(e.target)));
   document.querySelectorAll('#notes .journal-entry').forEach(c=>{observer.observe(c)});
 }
 if(document.body.classList.contains('lab-journal-archive')){
   const adjust=content=>{
     if(document.body.dataset.archiveView!=='tiles')return;
     const h=content.querySelector('h2'),p=content.querySelector('p');
     if(!h||!p||!content.clientHeight||getComputedStyle(p).display==='none')return;
     const card=content.closest('.entry');
     fitPhoneTitle(card,h);
     const line=parseFloat(getComputedStyle(p).lineHeight)||24;
     const space=card.getBoundingClientRect().bottom-parseFloat(getComputedStyle(card).paddingBottom)-p.getBoundingClientRect().top;
     const cap=card.querySelector('.journal-tile-image')?(phone.matches?5:4):(phone.matches?9:10);
     content.style.setProperty('--excerpt-lines',String(Math.max(phone.matches?0:1,Math.min(cap,Math.floor((space-2)/line)))));
   };
   if('ResizeObserver' in window){
     const observer=new ResizeObserver(entries=>entries.forEach(e=>adjust(e.target.closest('.content'))));
     document.querySelectorAll('.entry>.content').forEach(c=>{observer.observe(c);const title=c.querySelector('h2');if(title)observer.observe(title)});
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
