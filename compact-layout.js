/* Compact mobile homepage sections and expandable full bibliographic records. */
(() => {
 const phone=matchMedia('(max-width:760px)');
 // Keep short Japanese words intact in title cards at all viewport widths.
 // Work on rendered text only: the GitHub editor retains plain title strings.
 const titleWords=/ノーベル賞|受賞|スピーチ|現代建築|ルネサンス建築|建築史|建築論|[\p{Script=Katakana}ー]{3,}/gu;
 const mobileNoteWords=/再利用|結びとめる力|ローマ世界|ノーベル賞|受賞|スピーチ|現代建築|ルネサンス建築|建築史|建築論|[\p{Script=Katakana}ー]{3,}/gu;
 const titleSegmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('ja',{granularity:'word'}):null;
 const partsFor=(value,words=titleWords)=>{
   const parts=[];
   const segment=(text,base)=>{
     if(!titleSegmenter)return;
     for(const chunk of titleSegmenter.segment(text)){
       if(chunk.isWordLike&&/[\p{Script=Han}\p{Script=Katakana}\p{Script=Hiragana}]/u.test(chunk.segment)&&chunk.segment.length>=2&&chunk.segment.length<=8)
         parts.push({text:chunk.segment,index:base+chunk.index});
     }
   };
   let end=0;
   for(const m of value.matchAll(words)){
     segment(value.slice(end,m.index),end);
     if(m[0].length<=8)parts.push({text:m[0],index:m.index});else segment(m[0],m.index);
     end=m.index+m[0].length;
   }
   segment(value.slice(end),end);
   return parts;
 };
 for(const title of document.querySelectorAll('#notes .journal-entry>a,.lab-journal-archive .entry h2 a,#publications .pub h3 a,.lab-publications .work h3')){
   // Mobile wrapping may already have placed wbrs inside these three compounds.
   // Rejoin only generated word-boundary markup on the affected plain note
   // titles so the card can preserve the short compounds as single units.
   const narrowNote=phone.matches&&(title.matches('#notes .journal-entry>a')||(document.body.dataset.archiveView==='tiles'&&title.matches('.lab-journal-archive .entry h2 a')));
   if(narrowNote&&
      /再利用|結びとめる力|ローマ世界/.test(title.textContent)&&
      [...title.querySelectorAll('*')].every(e=>e.matches('wbr[data-ja-break],.ja-nowrap'))){
     title.textContent=title.textContent;
     title.classList.remove('ja-phrase-wrap');
   }
   const nodes=[],walker=document.createTreeWalker(title,NodeFilter.SHOW_TEXT);
   while(walker.nextNode()){
     const node=walker.currentNode;
     if(!node.parentElement.closest('.keep-tail,.ja-nowrap,.title-word'))nodes.push(node);
   }
   for(const node of nodes){
     const matches=partsFor(node.data,narrowNote?mobileNoteWords:titleWords);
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

 // A tap on the card's photograph, excerpt or background opens its real link.
 for(const card of document.querySelectorAll('#notes .journal-entry,#publications .pub,.lab-journal-archive .entry')){
   card.addEventListener('click',event=>{
     if(card.matches('.entry')&&document.body.dataset.archiveView!=='tiles')return;
     if(event.target.closest('a,button,input,select')||String(getSelection()).trim())return;
     card.querySelector('a[href]')?.click();
   });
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
       label.textContent=expanded?'閉じる':(phone.matches&&source?'書誌情報':'書誌情報を表示');
       button.setAttribute('aria-label',expanded?'書誌情報を閉じる':'書誌情報を表示');
     };
     apply(false);
     button.addEventListener('click',()=>apply(!work.classList.contains('is-expanded')));
     phone.addEventListener?.('change',()=>apply(work.classList.contains('is-expanded')));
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

 // Title-first cards at every width. Measure natural titles, then allocate
 // the remaining space to complete lines of secondary content. A common base height keeps the design compact; only a row with a long
 // title grows, with its neighbours matching that row.
 const homeNotes=[...document.querySelectorAll('#notes .journal-entry')];
 const homePubs=[...document.querySelectorAll('#publications .pub')];
 const notes=[...document.querySelectorAll('.lab-journal-archive .entry')];
 const works=[...document.querySelectorAll('.lab-publications .work.can-expand')];
 const visible=e=>e.getClientRects().length>0;
 const box=e=>e.getBoundingClientRect();
 const px=v=>parseFloat(v)||0;
 const line=e=>px(getComputedStyle(e).lineHeight)||24;
 const bottomPadding=e=>px(getComputedStyle(e).paddingBottom);
 const naturalLines=e=>e.scrollHeight?Math.max(1,Math.ceil((e.scrollHeight-1)/line(e))):Infinity;
 const titleFor=c=>c.matches('.journal-entry')?c.querySelector(':scope > a'):c.querySelector('h2,h3');
 const setVar=(e,key,value)=>{const v=String(value);if(e.style.getPropertyValue(key)!==v)e.style.setProperty(key,v)};
 const fitCollection=(cards,kind)=>{
   const usable=cards.filter(c=>visible(c)&&!c.classList.contains('is-expanded'));
   if(!usable.length)return;
   // A short, slightly denser headline on very narrow tiles preserves words
   // without forcing an unusually tall grid of otherwise short cards.
   for(const c of usable){
     const title=titleFor(c);
     if(!title)continue;
     title.classList.toggle('title-dense',box(c).width<205&&title.textContent.length>60);
     if(c.matches('.entry')){
       const photo=c.querySelector('.journal-tile-image');
       if(photo&&box(c).width<205&&title.textContent.length>60)setVar(c,'--phone-photo-height','44px');
       else c.style.removeProperty('--phone-photo-height');
     }
   }
   const cardKind=kind==='work'?'--publication-title-height':kind==='note'?'--journal-title-height':kind==='home-note'?'--home-note-title-height':'--home-pub-title-height';
   const needed=new Map();
   for(const c of usable){
     const title=titleFor(c);if(!title)continue;
     const actions=c.querySelector('.work-quick-actions');
     const actionSpace=kind==='work'?(actions?box(actions).height:36)+10:0;
     const secondary=c.querySelector(kind==='work'?'.detail':kind==='home-note'?'.home-note-excerpt':'p');
     const spare=secondary?line(secondary)+5:0;
     needed.set(c,Math.ceil(box(title).bottom-box(c).top+bottomPadding(c)+actionSpace+spare+2));
   }
   const parents=new Set(cards.filter(visible).map(c=>c.parentElement));
   for(const group of parents){
     const grid=getComputedStyle(group).gridTemplateColumns;
     const columns=Math.max(1,grid.split(/\s+/).length);
     const members=cards.filter(c=>c.parentElement===group&&visible(c));
     // The short homepage keeps a uniform height across both rows. The
     // archives otherwise keep their usual compact height, matching only
     // the row where an exceptionally long title needs more room.
     const count=kind.startsWith('home-')?members.length:columns;
     for(let i=0;i<members.length;i+=count){
       const row=members.slice(i,i+count);
       const height=Math.max(0,...row.map(c=>needed.get(c)||0));
       for(const c of row)setVar(c,cardKind,height+'px');
     }
   }
   for(const c of usable){
     const title=titleFor(c);if(!title)continue;
     const bottom=box(c).bottom-bottomPadding(c);
     if(kind==='work'){
       const content=c.querySelector(':scope > div'),actions=c.querySelector('.work-quick-actions');
       let left=(actions?box(actions).top:bottom-40)-box(title).bottom-8;
       const fields=[['.detail',3],['.author',1],['.translation',2]];
       for(const [selector,limit] of fields)for(const e of content.querySelectorAll(selector)){
         let count=0;
         if(!(phone.matches&&selector!=='.detail')){
           const full=naturalLines(e);
           count=Math.max(0,Math.min(full,limit,Math.floor((left-10)/line(e))));
         }
         setVar(e,'--card-lines',count);
         e.classList.toggle('card-omit',count===0);
         left-=count?count*line(e)+10:0;
       }
     }else{
       const p=c.querySelector(kind==='home-note'?'.home-note-excerpt':kind==='home-pub'?'p':'.content p');
       if(!p)continue;
       const top=visible(p)?box(p).top:box(title).bottom+px(getComputedStyle(title).marginBottom)+px(getComputedStyle(p).marginTop);
       const space=bottom-top;
       const cap=kind==='home-pub'?2:c.querySelector('.journal-tile-image')?(kind==='home-note'?4:5):10;
       const count=Math.max(0,Math.min(cap,Math.floor((space-1)/line(p))));
       setVar(kind==='note'?p.parentElement:p,kind==='note'?'--excerpt-lines':kind==='home-note'?'--home-excerpt-lines':'--phone-biblio-lines',count);
       p.classList.toggle('card-omit',count===0);
     }
   }
 };
 let scheduled=false;
 const fitAll=()=>{
   scheduled=false;
   fitCollection(homeNotes,'home-note');
   fitCollection(homePubs,'home-pub');
   if(document.body.dataset.archiveView==='tiles'){
     fitCollection(notes,'note');fitCollection(works,'work');
   }
 };
 const schedule=()=>{if(!scheduled){scheduled=true;requestAnimationFrame(fitAll)}};
 if(homeNotes.length||homePubs.length||notes.length||works.length){
   window.addEventListener('resize',schedule);
   window.addEventListener('load',schedule,{once:true});
   document.fonts?.ready.then(schedule);
   new MutationObserver(schedule).observe(document.body,{attributes:true,subtree:true,attributeFilter:['hidden','data-archive-view']});
   if('ResizeObserver' in window){
     const observer=new ResizeObserver(schedule);
     for(const c of [...homeNotes,...homePubs,...notes,...works]){
       const title=titleFor(c);if(title)observer.observe(title);
     }
   }
   document.addEventListener('click',e=>{if(e.target.closest('.work-expand,.compact-toggle,[data-view]'))schedule()});
   schedule();
 }
})();
