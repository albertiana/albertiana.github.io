/* Japanese mobile typography: offer break points between words, not glyphs.
   Only the displayed DOM changes; source text, links and search strings stay intact.
   No external service, and ordinary wrapping remains the fallback. */
(() => {
  'use strict';
  if (!document.documentElement.lang.toLowerCase().startsWith('ja')) return;
  // Prose is normally wrapped by the browser. Only brief title-like leads
  // and headings receive extra phrase-level break opportunities.
  const leadCopy = '.intro-text,.research-intro,.projects-intro,.projects-note,.section-intro,.field-intro,.student-hero p:not(.en),.research-hero p:not(.en):not(.research-lead),.teaching-hero p:not(.en):not(.teaching-lead),.about-intro p,.end-note p,.archive-head p,.lab-publications .intro p:not(.source),.article-top .article-intro';
  const titleLike = 'h1,h2,h3,h4,h5,h6,.research-lead,.teaching-lead,.student-lead,.essay-subtitle,.about-tagline,.entry-title,.related-title,.work-title';
  const proseExclude = 'figure,nav,header,footer,.en,.source,.meta,.crumb,.course-meta,.course-question,.photo-credit,.figure-credit,.eyebrow,.grant-source,.student-link,.research-essay-link';
  for (const el of document.querySelectorAll('main p,main .article-body li,main .article-body blockquote')) {
    if (el.closest(proseExclude) || el.closest(titleLike)) continue;
    el.classList.add('prose-copy');
    const length = Array.from(el.textContent.trim()).length;
    if (el.matches(leadCopy) || (el.matches('p') && length > 0 && length <= 110))
      el.classList.add('prose-left');
  }
  if (typeof Intl.Segmenter !== 'function') return;
  const narrow = matchMedia('(max-width: 760px)');
  const segmenter = new Intl.Segmenter('ja', {granularity: 'word'});
  const japanese = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
  const opening = /^[「『（〔［【〈《“‘]+$/u;
  const closing = /^[、。，．！？：；」』）〕］】〉》”’％…・々ー]+$/u;
  const suffix = /^(?:の|を|に|へ|が|は|も|と|や|で|か|ね|よ|し|て|た|だ|な|から|まで|より|など|について|ついて|ながら|けれど|けれども|ため|ために|たり|です|ます|でした|ました|ません|ない|たい|れる|られる|られ|ら|れ|れた|れる|まれ|まれて|さ|され|された|せ|せる|しょう|でしょう|でしょうか|ています|ている|った|って|たち|たちに|では|でも|にも|のは|のを|こと|ことが|帝|性|的|化|家|者|史|論|学|室|館|堂|邸|階|章|部|版|年|年度|年代|世紀|時代)$/u;
  const katakana = /^[\p{Script=Katakana}ー]+$/u;
  const katakanaEnd = /[\p{Script=Katakana}ー]$/u;
  const smallKana = /^[ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ]+$/u;
  const prefix = /^(?:再|未|不|旧|新|非|反|超|初期|後期|どう)$/u;
  const verbStem = /(?:取り|組み|受け|引き|書き|読み|考え|見|立ち|持ち|踏み|つくり|使い|建て)$/u;
  const verbNext = /^(?:組|組み|込|込み|込む|込ま|合|合わ|合わせ|上げ|直し|出し|継ぎ|続け|返し|取|戻し|換え|加え|つけ|受け|起こし|立て|建て)/u;
  const compoundStart = /(?:ルネサンス|イタリア|ヨーロッパ|近代|古代|西洋|中世|現代|日本|初期近代)$/u;
  const compoundEnd = /^(?:建築|都市|美術|芸術|文化|歴史|建築史|建築論|教会堂|建築家)$/u;
  const target = titleLike;
  const excluded = 'script,style,svg,math,pre,code,textarea,input,button,select,nav,[contenteditable],.keep-tail,.news-nowrap,.news-title-phrase,.ja-nowrap,[lang]:not([lang^="ja"])';
  // Keep short numeric citations, lifespan ranges and name components intact.
  // Long multi-part names can still break at a middle dot.
  const protectedPattern = /(?:[（(]\d{3,4}[–—−-]\d{2,4}[）)]|\bpp?\.\s*\d+(?:\s*[–—−-]\s*\d+)?|\d+\s*[–—−-]\s*\d+\s*(?:頁|ページ)?|\d{4}\.\d{1,2}(?:\.\d{1,2})?|[\p{Script=Katakana}ー]{2,9}(?:・[\p{Script=Katakana}ー]{1,9}){1,2})/gu;
  let breaks = [], atoms = [], parents = new Set(), active = false;

  function groups(text) {
    const result = [];
    let pending = '';
    for (const {segment} of segmenter.segment(text)) {
      if (opening.test(segment)) { pending += segment; continue; }
      const last = result.length - 1;
      const previous = last >= 0 ? result[last] : '';
      const canAttach = previous && !/\s$/u.test(previous) && !pending;
      const combine = canAttach && (
        closing.test(segment) || smallKana.test(segment) ||
        (katakanaEnd.test(previous) && katakana.test(segment) && previous.length + segment.length <= 18) ||
        (prefix.test(previous) && japanese.test(segment)) ||
        (verbStem.test(previous) && verbNext.test(segment)) ||
        (suffix.test(segment) && previous.length + segment.length <= 13) ||
        (compoundStart.test(previous) && compoundEnd.test(segment))
      );
      if (combine) result[last] += segment;
      else { result.push(pending + segment); pending = ''; }
    }
    if (pending) result.push(pending);
    return result;
  }

  function chunksFor(text, parent) {
    const result = [];
    let at = 0;
    const plain = value => groups(value).forEach(part => result.push({text:part,protected:false}));
    for (const match of text.matchAll(protectedPattern)) {
      plain(text.slice(at,match.index));
      const value = match[0];
      // Limit protected name length so that even 320px screens can accommodate it.
      const isName = /[\p{Script=Katakana}]/u.test(value);
      const maxName = parent.closest('h1,h2,h3,h4') ? 8 : 12;
      if (isName && value.length > maxName) {
        const parts = value.match(/[^・]+・?/gu) || [value];
        let name = '';
        for (const part of parts) {
          if (name && name.length + part.length > maxName) {
            result.push({text:name,protected:true});
            name = '';
          }
          name += part;
        }
        if (name) result.push({text:name,protected:name.length<=maxName});
      } else result.push({text:value,protected:true});
      at = match.index + value.length;
    }
    plain(text.slice(at));
    return result;
  }

  function addBreaks() {
    if (active) return;
    active = true;
    const nodes = [];
    for (const root of document.querySelectorAll('main')) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const p = node.parentElement;
          if (!p || (!japanese.test(node.data) && !Array.from(node.data.matchAll(protectedPattern)).length) || !p.closest(target) || p.closest(excluded))
            return NodeFilter.FILTER_REJECT;
          if (/^(?:nowrap|pre)$/.test(getComputedStyle(p).whiteSpace))
            return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      while (walker.nextNode()) nodes.push(walker.currentNode);
    }

    for (const node of nodes) {
      const p = node.parentElement;
      const chunks = chunksFor(node.data,p);
      if (!chunks.length || chunks.map(c=>c.text).join('') !== node.data) continue;
      const fragment = document.createDocumentFragment();
      chunks.forEach((chunk,i) => {
        if (i > 0 && !/\s$/u.test(chunks[i-1].text) && !/^\s/u.test(chunk.text)) {
          const wbr = document.createElement('wbr');
          wbr.dataset.jaBreak = '';
          fragment.append(wbr);
          breaks.push(wbr);
        }
        if (chunk.protected) {
          const span = document.createElement('span');
          span.className = 'ja-nowrap';
          span.textContent = chunk.text;
          fragment.append(span);
          atoms.push(span);
        } else fragment.append(document.createTextNode(chunk.text));
      });
      p.classList.add('ja-phrase-wrap');
      parents.add(p);
      node.replaceWith(fragment);
    }
  }
  function removeBreaks() {
    if (!active) return;
    breaks.forEach(b => b.remove());
    atoms.forEach(a => a.replaceWith(document.createTextNode(a.textContent)));
    parents.forEach(p => {p.classList.remove('ja-phrase-wrap');p.normalize();});
    breaks = []; atoms = []; parents = new Set(); active = false;
  }
  const refresh = () => narrow.matches ? addBreaks() : removeBreaks();
  refresh();
  if (narrow.addEventListener) narrow.addEventListener('change', refresh);
  else narrow.addListener(refresh);
})();
