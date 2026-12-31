// Deployed as the dedicated Cloudflare Worker. No secrets in source.
const ORIGIN="https://okakita-journal-editor.ikko0707.workers.dev";
const SITE="https://albertiana.github.io", REPO="albertiana/albertiana.github.io", OWNER=374253364;
const CLIENT="Iv23liVRqOBQLg0JSI81", CALLBACK=ORIGIN+"/callback";
const enc=new TextEncoder(), dec=new TextDecoder();
const headers={"Cache-Control":"no-store","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY","X-Robots-Tag":"noindex, nofollow","Content-Security-Policy":"default-src 'none'; script-src 'self'; style-src 'self' https://albertiana.github.io; img-src https://albertiana.github.io data:; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"};
const json=(obj,status=200)=>new Response(JSON.stringify(obj),{status,headers:{...headers,"Content-Type":"application/json; charset=utf-8"}});
const html=(s,status=200)=>new Response(s,{status,headers:{...headers,"Content-Type":"text/html; charset=utf-8"}});
const redirect=(url,cookies=[])=>{const h=new Headers({...headers,Location:url});for(const c of cookies)h.append("Set-Cookie",c);return new Response(null,{status:302,headers:h})};
const cookie=(name,val,age)=>name+"="+val+"; Path=/; Max-Age="+age+"; Secure; HttpOnly; SameSite=Lax";
const getCookie=(request,name)=>request.headers.get("Cookie")?.split(/;\s*/).find(x=>x.startsWith(name+"="))?.slice(name.length+1)||"";
function b64(bytes){let s="";for(let i=0;i<bytes.length;i+=32768)s+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(s)}
function b64url(bytes){return b64(bytes).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
function un64(s){return Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),x=>x.charCodeAt(0))}
const random=()=>b64url(crypto.getRandomValues(new Uint8Array(32)));
async function key(secret){return crypto.subtle.importKey("raw",await crypto.subtle.digest("SHA-256",enc.encode("okakita-session-v1:"+secret)),"AES-GCM",false,["encrypt","decrypt"])}
async function seal(data,secret){const iv=crypto.getRandomValues(new Uint8Array(12)), value=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv},await key(secret),enc.encode(JSON.stringify(data))));return b64url(iv)+"."+b64url(value)}
async function unseal(value,secret){try{const [iv,data]=value.split(".").map(un64);return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:"AES-GCM",iv},await key(secret),data)))}catch{return null}}
async function gh(token,path,opts={}){const r=await fetch("https://api.github.com"+path,{...opts,headers:{"Authorization":"Bearer "+token,"Accept":"application/vnd.github+json","User-Agent":"OKAKITA-Lab-Editor","X-GitHub-Api-Version":"2022-11-28",...opts.headers}});if(!r.ok)throw Error("GitHubとの通信に失敗しました ("+r.status+")");return r}
async function user(token){const u=await (await gh(token,"/user")).json();if(u.id!==OWNER||u.login!=="albertiana")throw Error("このアカウントには編集権限がありません");return u}
async function head(token){return (await (await gh(token,"/repos/"+REPO+"/git/ref/heads/main")).json()).object.sha}
async function file(token,path,ref){return (await gh(token,"/repos/"+REPO+"/contents/"+path+"?ref="+ref,{headers:{"Accept":"application/vnd.github.raw+json"}})).text()}
const validId=id=>/^[0-9a-f]{12}$/.test(id||"");
const esc=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
const attr=s=>esc(s).replace(/"/g,"&quot;").replace(/'/g,"&#39;");
function unescape(s){return s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(nbsp|amp|lt|gt|quot|apos));/gi,(m,x,n,k)=>x?String.fromCodePoint(parseInt(x,16)):n?String.fromCodePoint(Number(n)):({nbsp:"\u00a0",amp:"&",lt:"<",gt:">",quot:'"',apos:"'"}[k.toLowerCase()]||m))}
const plain=s=>unescape(s.replace(/<[^>]+>/g," ")).replace(/\s+/g," ").trim();
function article(source,patches=null,marked=false){
 const m=source.match(/(<div class="article-top"[^>]*>)([\s\S]*?)(<article class="article-body">)([\s\S]*?)(<\/article>)/);
 if(!m)throw Error("記事の構造を確認できません");
 const tm=m[2].match(/<h1>([\s\S]*?)<\/h1>/);if(!tm||/<[^>]+>/.test(tm[1]))throw Error("見出しの構造を確認できません");
 const values=[], edited=new Map((patches||[]).map(x=>[x.index,x]));
 function segment(raw){
   const before=unescape(raw);if(!before.trim())return raw;
   const i=values.length;values.push(before);const patch=edited.get(i);
   if(patch&&patch.before!==before)throw Error("元の文章が更新されています。読み込み直してください");
   const content=patch?esc(patch.after):raw;
   return marked?'<span class="editable-segment" data-edit-index="'+i+'">'+content+'</span>':content;
 }
 const rewrittenTop=m[2].replace(tm[0],()=>"<h1>"+segment(tm[1])+"</h1>");
 const stack=[], voids=new Set(["img","br","hr","wbr","input","source","area","meta","link","col"]), eligible=new Set(["p","li","h2","h3","h4","blockquote","figcaption"]);
 const rx=/<!--[\s\S]*?-->|<(?:[^"'<>]|"[^"]*"|'[^']*')*>|[^<]+|</g;
 const newBody=m[4].replace(rx,t=>{
  if(t.startsWith("<")){const e=t.match(/^<(\/?)([a-zA-Z0-9]+)\b/);if(e){const tag=e[2].toLowerCase();if(e[1]){const i=stack.lastIndexOf(tag);if(i>=0)stack.splice(i)}else if(!voids.has(tag)&&!t.endsWith("/>"))stack.push(tag)}return t}
  return stack.some(x=>eligible.has(x))&&!stack.some(x=>["a","script","style"].includes(x))?segment(t):t;
 });
 if(patches&&[...edited.keys()].some(i=>i>=values.length))throw Error("編集箇所が一致しません");
 const result=m[1]+rewrittenTop+m[3]+newBody+m[5];
 return {source:source.replace(m[0],()=>result),markup:result.replace(/<p class="crumb">[\s\S]*?<\/p>/,""),original:values,oldTitle:values[0],title:edited.get(0)?.after??values[0],oldBody:m[4],body:newBody};
}
function updateMeta(source,title,oldTitle,excerpt,oldExcerpt){
 let s=source;
 if(title!==oldTitle)s=s.replace(/(<title>)([^<]*)(<\/title>)/,(_,a,b,c)=>a+b.replace(esc(oldTitle),()=>esc(title))+c).replace(/(<meta (?:property="og:title"|name="twitter:title") content=")([^"]*)(")/g,(_,a,b,c)=>a+b.replace(attr(oldTitle),()=>attr(title))+c);
 if(excerpt!==oldExcerpt)s=s.replace(/(<meta (?:name="description"|property="og:description"|name="twitter:description") content=")[^"]*(")/g,(_,a,b)=>a+attr(excerpt)+b);
 return s;
}
function replaceNotesLinks(source,id,oldTitle,title){
 const re=new RegExp('(<a\\b[^>]*href="[^"]*'+id+'\\.html"[^>]*>)([\\s\\S]*?)(<\\/a>)','g');
 return source.replace(re,(m,a,b,c)=>a+b.replace(esc(oldTitle),()=>esc(title))+c);
}
const paragraphs=body=>[...body.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map(m=>plain(m[1])).filter(Boolean);
const summarize=(body,n)=>{const p=paragraphs(body).join("　");const chars=Array.from(p);return chars.length>n?chars.slice(0,n).join("")+"…":p};
const introOf=source=>unescape(source.match(/<meta name="journal-intro" content="([^"]*)"\s*\/?>/)?.[1]||"");
function setIntro(source,intro){
 const tag=intro?'<meta name="journal-intro" content="'+attr(intro)+'">':'';
 const rx=/<meta name="journal-intro" content="[^"]*"\s*\/?>/;
 return rx.test(source)?source.replace(rx,()=>tag):tag?source.replace("</head>",()=>tag+"\n</head>"):source;
}
function updateCardExcerpt(snippet,body,intro=""){return snippet.replace(/(<p(?: class="home-note-excerpt")?>)[\s\S]*?(<\/p>)/,(_,a,b)=>a+esc(intro||summarize(body,500))+b)}
function updateArchive(source,id,info,excerpt,oldExcerpt){
 const re=new RegExp('<li\\b[^>]*data-id="'+id+'"[\\s\\S]*?<\\/li>');
 const m=source.match(re);if(!m)throw Error("研究ノート一覧に記事がありません");
 let x=m[0].replace(/data-title="[^"]*"/,()=> 'data-title="'+attr(info.title)+'"').replace(/data-excerpt="[^"]*"/,()=> 'data-excerpt="'+attr(excerpt)+'"');
 x=replaceNotesLinks(x,id,info.oldTitle,info.title);
 if(info.body!==info.oldBody||info.intro!==info.oldIntro)x=updateCardExcerpt(x,info.body,info.intro);
 return source.replace(m[0],()=>x);
}
function updateRSS(source,id,title,excerpt){
 const m=[...source.matchAll(/<item>[\s\S]*?<\/item>/g)].find(x=>x[0].includes("/journal/articles/"+id+".html"));
 if(!m)throw Error("RSSの該当記事が見つかりません");
 let s=m[0].replace(/<title>[\s\S]*?<\/title>/,()=>"<title>"+esc(title)+"</title>").replace(/<description>[\s\S]*?<\/description>/,()=>"<description>"+esc(excerpt)+"</description>");
 return source.replace(m[0],()=>s);
}
function updateHome(source,id,info){return source.replace(/<li class="journal-entry">[\s\S]*?<\/li>/g,m=>{
 if(!m.includes(id+".html"))return m;
 const linked=replaceNotesLinks(m,id,info.oldTitle,info.title);
 return info.body!==info.oldBody||info.intro!==info.oldIntro?updateCardExcerpt(linked,info.body,info.intro):linked;
})}
function validateChanges(changes){
 if(!Array.isArray(changes)||changes.length>1000)throw Error("修正内容を確認してください");
 const indices=new Set();let size=0;
 for(const p of changes){if(!Number.isInteger(p.index)||p.index<0||indices.has(p.index)||typeof p.before!=="string"||typeof p.after!=="string"||p.after.length>30000||!p.after.trim()||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(p.after))throw Error("修正内容を確認してください");indices.add(p.index);size+=p.after.length}
 if(size>200000)throw Error("一度に変更できる文章量を超えています");
}
async function publish(token,payload){
 const {id,base,changes,intro:patchIntro}=payload;if(!validId(id)||!(/^[0-9a-f]{40}$/.test(base||"")))throw Error("記事を確認できません");validateChanges(changes);
 if(patchIntro!==undefined&&(!patchIntro||typeof patchIntro.before!=="string"||typeof patchIntro.after!=="string"||Array.from(patchIntro.after).length>300||/[\u0000-\u001f]/.test(patchIntro.after)))throw Error("紹介文は300文字以内で入力してください");
 if(!changes.length&&(!patchIntro||patchIntro.before===patchIntro.after))throw Error("修正がありません");
 const current=await head(token);if(current!==base)throw Error("サイトが更新されました。下書きを保存し、最新の記事を読み込み直してください");
 const path="journal/articles/"+id+".html", paths=[path,"journal/index.html","journal/catalog.json","journal/search-index.json","journal/feed.xml","site-footer.js","journal/editor/references.json"];
 const texts=await Promise.all(paths.map(p=>file(token,p,base)));const files=Object.fromEntries(paths.map((p,i)=>[p,texts[i]]));
 const info=article(files[path],changes);
 info.oldIntro=introOf(files[path]);info.intro=info.oldIntro;
 if(patchIntro){if(patchIntro.before!==info.oldIntro)throw Error("紹介文が更新されています。読み込み直してください");info.intro=patchIntro.after.trim();}
 if(info.intro!==info.oldIntro)info.source=setIntro(info.source,info.intro);
 const catalog=JSON.parse(files["journal/catalog.json"]);const rec=catalog.find(x=>x.id===id);if(!rec)throw Error("記事が登録されていません");
 const entry=files["journal/index.html"].match(new RegExp('<li\\b[^>]*data-id="'+id+'"[^>]*>'))?.[0];
 if(!entry)throw Error("記事一覧を確認できません");
 const oldExcerpt=unescape(entry.match(/data-excerpt="([^"]*)"/)?.[1]||"");
 const oldFirst=paragraphs(info.oldBody)[0],newFirst=paragraphs(info.body)[0];
 const excerpt=info.intro||(info.oldIntro!==info.intro||oldFirst!==newFirst?summarize(info.body,180):oldExcerpt);
 const updates={};
 updates[path]=updateMeta(info.source,info.title,info.oldTitle,excerpt,oldExcerpt);
 updates["journal/index.html"]=updateArchive(files["journal/index.html"],id,info,excerpt,oldExcerpt);
 if(rec.title!==info.title){rec.title=info.title;updates["journal/catalog.json"]=JSON.stringify(catalog,null,2)+"\n"}
 if(info.body!==info.oldBody){const search=JSON.parse(files["journal/search-index.json"]);search[id]=plain(info.body);updates["journal/search-index.json"]=JSON.stringify(search)}
 updates["journal/feed.xml"]=updateRSS(files["journal/feed.xml"],id,info.title,excerpt);
 const date=new Date(Date.now()+9*3600000).toISOString().slice(0,10);
 updates["site-footer.js"]=files["site-footer.js"].replace(/const updated = '\d{4}-\d{2}-\d{2}';/,"const updated = '"+date+"';");
 const refs=JSON.parse(files["journal/editor/references.json"])[id]||[];
 const other=[...new Set(["index.html",...refs])].filter(p=>p!=="journal/index.html"&&p!==path&&(/^(?:index\.html|(?:journal\/articles|research|about|education|students|en|contact|publications)\/[a-zA-Z0-9_-]+\.html)$/.test(p)));
 for(const p of other){const text=await file(token,p,base);files[p]=text;const out=p==="index.html"?updateHome(text,id,info):replaceNotesLinks(text,id,info.oldTitle,info.title);if(out!==text)updates[p]=out}
 const additions=Object.entries(updates).filter(([p,s])=>s!==files[p]).map(([path,content])=>({path,contents:b64(enc.encode(content))}));
 if(!additions.length)throw Error("変更がありません");
 const query="mutation($input:CreateCommitOnBranchInput!){createCommitOnBranch(input:$input){commit{oid url}}}";
 const res=await (await gh(token,"/graphql",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query,variables:{input:{branch:{repositoryNameWithOwner:REPO,branchName:"main"},expectedHeadOid:base,message:{headline:"Update journal note "+id},fileChanges:{additions}}}})})).json();
 const commit=res.data?.createCommitOnBranch?.commit;
 if(!commit)throw Error("GitHubへの保存ができませんでした。競合または権限をご確認ください");
 return {commit:commit.oid,url:SITE+"/journal/articles/"+id+".html"};
}
function loginPage(){return html('<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="https://albertiana.github.io/journal/editor/editor.css"><title>岡北研究室｜研究ノート編集</title><body><main class="editor-main"><div class="editor-info"><img src="https://albertiana.github.io/okakita-icon.png" width="52" alt=""><h2>研究ノート編集</h2><p>岡北研究室の管理者専用です。GitHubで本人認証してから記事を編集できます。</p><p><a href="/login">GitHubでログイン →</a></p><p><a href="https://albertiana.github.io/journal/">研究ノートに戻る</a></p></div></main></body></html>')}
export default {async fetch(req,env){
 try{
  const url=new URL(req.url), secret=env.GITHUB_CLIENT_SECRET;
  if(url.origin!==ORIGIN)return new Response("Not found",{status:404});
  if(!secret)return html("<p>認証設定中です。</p>",503);
  if(url.pathname==="/login"&&req.method==="GET"){
   const state=random(), verifier=random(), id=validId(url.searchParams.get("article"))?url.searchParams.get("article"):"";
   const packed=await seal({state,verifier,id,exp:Date.now()+600000},secret);
   const challenge=b64url(new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(verifier))));
   const auth=new URL("https://github.com/login/oauth/authorize");
   for(const [k,v] of Object.entries({client_id:CLIENT,redirect_uri:CALLBACK,state,code_challenge:challenge,code_challenge_method:"S256"}))auth.searchParams.set(k,v);
   return redirect(auth.toString(),[cookie("__Host-okakita-oauth",packed,600)]);
  }
  if(url.pathname==="/callback"&&req.method==="GET"){
   const data=await unseal(getCookie(req,"__Host-okakita-oauth"),secret);
   if(!data||data.exp<Date.now()||data.state!==url.searchParams.get("state")||!url.searchParams.get("code"))return html("<p>認証の確認に失敗しました。<a href='/login'>もう一度ログイン</a></p>",403);
   const response=await fetch("https://github.com/login/oauth/access_token",{method:"POST",headers:{"Accept":"application/json","Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:CLIENT,client_secret:secret,code:url.searchParams.get("code"),code_verifier:data.verifier,redirect_uri:CALLBACK})});
   const token=await response.json();if(!response.ok||!token.access_token)return html("<p>認証に失敗しました。<a href='/login'>再試行</a></p>",403);
   await user(token.access_token);
   const age=Math.min(7200,Number(token.expires_in)||7200);
   const session=await seal({token:token.access_token,exp:Date.now()+age*1000},secret);
   return redirect("/editor"+(data.id?"?article="+data.id:""),[cookie("__Host-okakita-session",session,age),cookie("__Host-okakita-oauth","",0)]);
  }
  const session=await unseal(getCookie(req,"__Host-okakita-session"),secret);const signed=session?.exp>Date.now()&&typeof session.token==="string";
  if(url.pathname==="/"&&req.method==="GET")return signed?redirect("/editor"):loginPage();
  if(url.pathname==="/logout"&&req.method==="POST"&&req.headers.get("Origin")===ORIGIN)return redirect("/",[cookie("__Host-okakita-session","",0)]);
  if(!signed)return url.pathname.startsWith("/api/")?json({error:"ログインが必要です"},401):redirect("/login"+(validId(url.searchParams.get("article"))?"?article="+url.searchParams.get("article"):""));
  if(req.method==="GET"&&["/editor","/assets/editor.js","/assets/editor.css"].includes(url.pathname)){
   const target=url.pathname==="/editor"?"index.html":url.pathname.split("/").pop();
   const r=await fetch(SITE+"/journal/editor/"+target,{cache:"no-store"});if(!r.ok)return html("<p>編集画面を読み込めませんでした。</p>",503);
   return new Response(r.body,{headers:{...headers,"Content-Type":target.endsWith(".js")?"text/javascript; charset=utf-8":target.endsWith(".css")?"text/css; charset=utf-8":"text/html; charset=utf-8"}});
  }
  await user(session.token);
  if(url.pathname==="/api/catalog"&&req.method==="GET"){const base=await head(session.token);return json(JSON.parse(await file(session.token,"journal/catalog.json",base)))}
  if(url.pathname==="/api/article"&&req.method==="GET"){const id=url.searchParams.get("id");if(!validId(id))return json({error:"記事が見つかりません"},404);const base=await head(session.token);const info=article(await file(session.token,"journal/articles/"+id+".html",base),null,true);return json({base,markup:info.markup,original:info.original,intro:introOf(info.source),autoIntro:summarize(info.body,180)})}
  if(url.pathname==="/api/publish"&&req.method==="POST"){
   if(req.headers.get("Origin")!==ORIGIN||!req.headers.get("Content-Type")?.startsWith("application/json"))return json({error:"保存元を確認できません"},403);
   const body=await req.text();if(body.length>450000)return json({error:"修正内容が大きすぎます"},400);
   return json(await publish(session.token,JSON.parse(body)));
  }
  return json({error:"Not found"},404);
 }catch(e){return json({error:e.message||"処理に失敗しました"},400)}
}};
export {article,updateMeta,updateArchive,updateRSS,updateHome,replaceNotesLinks,validateChanges,publish,introOf,setIntro};
