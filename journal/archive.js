(() => {
 const q=document.getElementById('query'),year=document.getElementById('year'),cat=document.getElementById('category'),result=document.getElementById('result'),empty=document.getElementById('empty'),reset=document.getElementById('reset');
 const entries=[...document.querySelectorAll('.entry')],links=entries.map(e=>e.querySelector('h2 a')).filter(Boolean);
 let fullText=null,loading=null,failed=false;
 const normal=s=>(s||'').normalize('NFKC').toLocaleLowerCase().trim();
 // The URL is the source of truth for the filter, including shared/deep links.
 const readFilters=()=>{
  const params=new URLSearchParams(location.search);
  const selectValue=(select,key)=>[...select.options].some(o=>o.value===params.get(key))?params.get(key):'';
  q.value=params.get('q')||'';year.value=selectValue(year,'year');cat.value=selectValue(cat,'category');
 };
 const filterParams=()=>{
  const params=new URLSearchParams();
  for(const [key,value] of [['q',q.value.trim()],['year',year.value],['category',cat.value]])if(value)params.set(key,value);
  return params;
 };
 const syncFilters=()=>{
  const params=filterParams(),url=new URL(location.href);
  for(const key of ['q','year','category']){
   if(params.has(key))url.searchParams.set(key,params.get(key));else url.searchParams.delete(key);
  }
  if(url.href!==location.href)try{history.replaceState(history.state,'',url.href)}catch(_){}
  // Carry only the filter itself, never an arbitrary destination. The article
  // removes this transient parameter on arrival, keeping its share URL clean.
  for(const link of links){
   const dest=new URL(link.href);
   if(params.size)dest.searchParams.set('journalReturn',params.toString());else dest.searchParams.delete('journalReturn');
   if(dest.href!==link.href)link.href=dest.href;
  }
 };
 const update=()=>{
  const words=normal(q.value).split(/\s+/).filter(Boolean),y=year.value,c=cat.value;
  let count=0;
  for(const e of entries){const hay=normal([e.dataset.title,e.dataset.excerpt,e.dataset.category,fullText?.[e.dataset.id]||''].join(' '));const show=(!y||e.dataset.year===y)&&(!c||e.dataset.category===c)&&words.every(w=>hay.includes(w));e.hidden=!show;if(show)count++}
  result.textContent=count+'件の記事'+(words.length&&!fullText?(failed?'（タイトル・抜粋検索）':'（本文索引の読込中）'):'');
  empty.hidden=count!==0;
 };
 const fetchSearch=()=>{if(fullText||loading||failed)return;loading=fetch('search-index.json').then(r=>{if(!r.ok)throw new Error('not available');return r.json()}).then(x=>{fullText=x;update()}).catch(()=>{failed=true;update()});};
 let wait;
 const change=()=>{clearTimeout(wait);syncFilters();update()};
 const restore=()=>{readFilters();if(q.value.trim())fetchSearch();change()};
 q.addEventListener('input',()=>{if(q.value.trim())fetchSearch();syncFilters();clearTimeout(wait);wait=setTimeout(update,110)});
 year.addEventListener('change',change);cat.addEventListener('change',change);
 reset.addEventListener('click',()=>{q.value='';year.value='';cat.value='';change();q.focus()});
 window.addEventListener('popstate',restore);
 window.addEventListener('pageshow',e=>{if(e.persisted)restore()});
 restore();
})();
