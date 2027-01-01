// Display the editable introduction from the same metadata used by the archive.
// No duplicated article text: editing or clearing it in the journal editor
// automatically updates the article's introductory paragraph, too.
(() => {
  'use strict';
  const intro = document.querySelector('meta[name="journal-intro"]')?.content.trim();
  const top = document.querySelector('.article-top');
  // Keep the article editor's source title plain. Only the displayed title
  // receives Japanese phrase groups at rendering time, at every screen width.
  const title = top?.querySelector('h1');
  if (title && title.childElementCount === 0 && typeof Intl.Segmenter === 'function') {
    const text = title.textContent;
    const segmenter = new Intl.Segmenter('ja', {granularity:'word'});
    const jp = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
    const opening = /^[「『（〔［【〈《“‘]+$/u;
    const closing = /^[、。，．！？：；」』）〕］】〉》”’％…・々ー]+$/u;
    const particle = /^(?:の|を|に|へ|が|は|も|と|や|で|か|な|から|まで|より|ある|について|として|された|する|して|した|ない|もの|こと|的|性|家|史|論|学|章|年|力)$/u;
    const prefix = /^(?:再|未|不|非|新|旧|初期|後期)$/u;
    const special = /揃わないものを|結びとめる力：|ローマ的 varietas の系譜|ノーベル賞|建築史|建築論|ルネサンス建築|現代建築|[\p{Script=Katakana}ー]{3,}|\d{3,4}[–—−-]\d{2,4}年?/gu;
    const tokens = [];
    let end = 0;
    const add = (part) => { for (const item of segmenter.segment(part)) tokens.push(item.segment); };
    for (const match of text.matchAll(special)) {
      add(text.slice(end,match.index));
      tokens.push(match[0]);
      end = match.index + match[0].length;
    }
    add(text.slice(end));
    const groups = [];
    let pending = '';
    for (const token of tokens) {
      // Pair opening punctuation with the following word; punctuation and
      // particles belong to the preceding phrase where there is room.
      if (opening.test(token)) { pending += token; continue; }
      const previous = groups.at(-1);
      if (!pending && previous && !/\s$/u.test(previous) &&
          (closing.test(token) || ((particle.test(token) || prefix.test(previous)) && previous.length + token.length <= 9))) {
        groups[groups.length-1] += token;
      } else {
        groups.push(pending+token); pending='';
      }
    }
    if (pending) groups.push(pending);
    if (groups.join('') === text) {
      const fragment = document.createDocumentFragment();
      groups.forEach((group,i) => {
        if (i && !/\s$/u.test(groups[i-1]) && !/^\s/u.test(group)) fragment.append(document.createElement('wbr'));
        if (group === 'ローマ的 varietas の系譜') {
          const span = document.createElement('span');
          span.className = 'article-title-subtitle keep-tail';
          const rest = document.createElement('span');
          rest.className = 'keep-tail';
          rest.textContent = 'varietas の系譜';
          span.append('ローマ的 ',rest);
          fragment.append(span);
        } else if (jp.test(group) && group.length <= 10 && !/\s/u.test(group)) {
          const span = document.createElement('span');
          span.className = 'article-title-phrase keep-tail';
          span.textContent = group;
          fragment.append(span);
        } else fragment.append(document.createTextNode(group));
      });
      title.replaceChildren(fragment);
      title.classList.add('article-title-phrased');
    }
  }
  if (!intro || !top || top.querySelector('.article-intro')) return;
  const paragraph = document.createElement('p');
  paragraph.className = 'article-intro';
  // A short semantic ending prevents an isolated verb suffix on a new line.
  const ending = intro.endsWith('について考えます。') ? 'について考えます。' : '考えます。';
  if (intro.endsWith(ending)) {
    const unit = document.createElement('span');
    unit.className = 'read-unit';
    unit.textContent = ending;
    paragraph.append(intro.slice(0, -ending.length), document.createElement('wbr'), unit);
  } else paragraph.textContent = intro;
  top.append(paragraph);
})();
