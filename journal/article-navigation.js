/* Keep the originating journal filters while reading, including adjacent notes.
 * Use history.state for reload/back-forward; normal article URLs remain clean. */
(() => {
 const archive = new URL('../index.html',location.href);
 const articleDir = new URL('.',location.href);
 const current = new URL(location.href);
 const cleanParams = value => {
  const input = new URLSearchParams(value||''),output = new URLSearchParams();
  for(const key of ['q','year','category']){
   const v=input.get(key)?.trim();
   if(v)output.set(key,v);
  }
  return output.toString();
 };
 const referrerFilters=()=>{
  if(!document.referrer)return '';
  try{
   const source=new URL(document.referrer);
   if(source.origin===archive.origin&&(source.pathname===archive.pathname||source.pathname===new URL('.',archive).pathname))
    return cleanParams(source.search);
  }catch(_){}
  return '';
 };
 const carried=current.searchParams.get('journalReturn');
 const saved=history.state?.journalReturn;
 const filters=cleanParams(carried!==null?carried:typeof saved==='string'?saved:referrerFilters());
 if(carried!==null||filters){
  current.searchParams.delete('journalReturn');
  try{history.replaceState({...history.state,journalReturn:filters},'',current.href)}catch(_){}
 }
 if(!filters)return;
 archive.search=filters;
 // The global archive menu remains an unfiltered entry point. Only the
 // reading trail's explicit return links and article-to-article links change.
 for(const link of document.querySelectorAll('.crumb a,.article-bottom a')){
  const dest=new URL(link.href);
  if(dest.origin===archive.origin&&dest.pathname===archive.pathname&&!dest.search&&!dest.hash)link.href=archive.href;
 }
 for(const link of document.querySelectorAll('.article-series a,.related-notes a,.article-bottom a,.article-body a')){
  const dest=new URL(link.href);
  if(dest.origin===articleDir.origin&&dest.pathname.startsWith(articleDir.pathname)&&/^[0-9a-f]+\.html$/.test(dest.pathname.slice(articleDir.pathname.length))){
   dest.searchParams.set('journalReturn',filters);
   link.href=dest.href;
  }
 }
})();
