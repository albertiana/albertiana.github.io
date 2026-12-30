(() => {
  "use strict";
  const articleId="4904db732644", path="../articles/"+articleId+".html", draftKey="okakita-journal-editor-preview-v1:"+articleId;
  const $=id=>document.getElementById(id);
  const status=$("status"), host=$("article"), modeButtons=[$("edit"),$("preview")];
  let original=[], current=[], spans=[], sourceDoc, editing=true, saved="";
  function fingerprint(values){
    // Detect a changed base article before restoring a saved local draft.
    let h=2166136261; for(const ch of JSON.stringify(values)){h=Math.imul(h^ch.codePointAt(0),16777619)}
    return (h>>>0).toString(16);
  }
  function sync(){
    current=spans.map(s=>s.textContent);
    spans.forEach((s,i)=>s.dataset.changed=String(current[i]!==original[i]));
  }
  function report(extra){
    const n=current.reduce((n,s,i)=>n+(s!==original[i]),0);
    status.textContent=extra|| (n? n+" 箇所を修正中"+(JSON.stringify(current)===saved?" · 保存済み":" · 未保存"):"修正はありません");
  }
  function changeMode(enabled){
    sync(); editing=enabled;
    host.classList.toggle("editor-active",enabled);
    for(const span of spans){
      if(enabled){span.setAttribute("contenteditable","plaintext-only");span.setAttribute("tabindex","0");span.setAttribute("spellcheck","false")}
      else{span.removeAttribute("contenteditable");span.removeAttribute("tabindex");span.removeAttribute("spellcheck")}
    }
    modeButtons.forEach((b,i)=>b.setAttribute("aria-pressed",String(enabled===!i)));
    report(enabled?null:"プレビュー中 · 公開ページには未反映");
  }
  function save(){
    sync();
    try{localStorage.setItem(draftKey,JSON.stringify({articleId,base:fingerprint(original),values:current}));saved=JSON.stringify(current);report("下書きをこのブラウザに保存しました")}
    catch(e){report("保存できませんでした。修正内容をファイルに保存してください")}
  }
  function download(){
    sync();const changes=current.flatMap((value,i)=>value===original[i]?[]:[{segment:i,before:original[i],after:value}]);
    const payload={articleId,base:fingerprint(original),changes};
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}));a.download="研究ノート修正_"+articleId+".json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);report("修正内容をファイルに保存しました");
  }
  function insertPlainText(text){
    const selection=getSelection();if(!selection||selection.rangeCount===0)return;
    const rng=selection.getRangeAt(0);const node=document.createTextNode(text.replace(/[\r\n]+/g," "));
    rng.deleteContents();rng.insertNode(node);rng.setStartAfter(node);rng.collapse(true);selection.removeAllRanges();selection.addRange(rng);sync();report();
  }
  async function load(){
    try{
      const res=await fetch(path,{cache:"no-cache"});if(!res.ok)throw Error("読み込みに失敗しました");
      sourceDoc=new DOMParser().parseFromString(await res.text(),"text/html");
      const top=sourceDoc.querySelector(".article-top"), body=sourceDoc.querySelector(".article-body");if(!top||!body)throw Error("記事を読み込めません");
      const clonedTop=top.cloneNode(true),clonedBody=body.cloneNode(true);
      // Only present the original article, not its scripts, analytics, or navigation.
      clonedTop.querySelector(".crumb")?.remove();
      host.replaceChildren(clonedTop,clonedBody);
      host.querySelectorAll("a[href]").forEach(a=>{a.href=new URL(a.getAttribute("href"),new URL(path,location.href)).href;a.target="_blank";a.rel="noopener noreferrer"});
      host.querySelectorAll("img[src]").forEach(img=>img.src=new URL(img.getAttribute("src"),new URL(path,location.href)).href);
      const targets=host.querySelectorAll(".article-top h1,.article-body p,.article-body h2,.article-body h3,.article-body h4,.article-body li,.article-body blockquote,.article-body figcaption");
      const nodes=[];
      for(const block of targets){const walker=document.createTreeWalker(block,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.nodeValue.trim()&&!n.parentElement.closest("a,script,style,.editable-segment")?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT});while(walker.nextNode())if(!nodes.includes(walker.currentNode))nodes.push(walker.currentNode)}
      for(const node of nodes){
        const span=document.createElement("span");span.className="editable-segment";span.textContent=node.nodeValue;
        original.push(node.nodeValue);node.replaceWith(span);spans.push(span);
        span.addEventListener("input",()=>{sync();report()});
        span.addEventListener("beforeinput",e=>{if(["insertParagraph","insertLineBreak","insertFromDrop"].includes(e.inputType))e.preventDefault()});
        span.addEventListener("paste",e=>{e.preventDefault();insertPlainText(e.clipboardData.getData("text/plain"))});
        span.addEventListener("drop",e=>e.preventDefault());
      }
      try{const draft=JSON.parse(localStorage.getItem(draftKey)||"null");if(draft?.base===fingerprint(original)&&draft.values?.length===original.length&&draft.values.every(v=>typeof v==="string")){spans.forEach((s,i)=>s.textContent=draft.values[i]);saved=JSON.stringify(draft.values)}}catch{}
      sync();changeMode(true);
      modeButtons[0].onclick=()=>changeMode(true);modeButtons[1].onclick=()=>changeMode(false);$("save").onclick=save;$("export").onclick=download;
      $("reset").onclick=()=>{sync();if(current.some((x,i)=>x!==original[i])&&!confirm("このブラウザの修正を取り消し、公開中の文章に戻しますか？"))return;spans.forEach((s,i)=>s.textContent=original[i]);try{localStorage.removeItem(draftKey)}catch{}saved="";sync();report("元の文章に戻しました")};
      host.setAttribute("aria-busy","false");
    }catch(e){report("記事を読み込めませんでした。もう一度開いてください。");host.setAttribute("aria-busy","false");document.querySelectorAll("button").forEach(b=>b.disabled=true)}
  }
  load();
})();
