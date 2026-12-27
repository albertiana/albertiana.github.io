(() => {
 const q=document.getElementById('query'),year=document.getElementById('year'),cat=document.getElementById('category'),result=document.getElementById('result'),empty=document.getElementById('empty'),reset=document.getElementById('reset');
 const entries=[...document.querySelectorAll('.entry')];let fullText=null,loading=null,failed=false;
 const normal=s=>(s||'').normalize('NFKC').toLocaleLowerCase().trim();
 const update=()=>{
  const words=normal(q.value).split(/\s+/).filter(Boolean),y=year.value,c=cat.value;
  let count=0;
  for(const e of entries){const hay=normal([e.dataset.title,e.dataset.excerpt,e.dataset.category,fullText?.[e.dataset.id]||''].join(' '));const show=(!y||e.dataset.year===y)&&(!c||e.dataset.category===c)&&words.every(w=>hay.includes(w));e.hidden=!show;if(show)count++}
  result.textContent=count+'件の記事'+(words.length&&!fullText?(failed?'（タイトル・抜粋検索）':'（本文索引の読込中）'):'');
  empty.hidden=count!==0;
 };
 const fetchSearch=()=>{if(fullText||loading||failed)return;loading=fetch('search-index.json').then(r=>{if(!r.ok)throw new Error('not available');return r.json()}).then(x=>{fullText=x;update()}).catch(()=>{failed=true;update()});};
 let wait; q.addEventListener('input',()=>{if(q.value.trim())fetchSearch();clearTimeout(wait);wait=setTimeout(update,110)});
 year.addEventListener('change',update);cat.addEventListener('change',update);
 reset.addEventListener('click',()=>{q.value='';year.value='';cat.value='';update();q.focus()});
 update();
})();
