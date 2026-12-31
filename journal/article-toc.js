/* Generate a reading guide from the article's actual headings, not a second
   copy of the text. The same guide therefore follows edits to headings. */
(() => {
  'use strict';
  const body = document.querySelector('.article-wrap > .article-body');
  if (!body || document.getElementById('article-toc')) return;
  const headings = [...body.querySelectorAll('h2,h3,h4,h5,h6')]
    .filter(h => h.textContent.trim());
  if (headings.length < 3) return;

  const toc = document.createElement('details');
  toc.className = 'article-toc';
  toc.id = 'article-toc';
  const summary = document.createElement('summary');
  summary.textContent = '本文の目次';
  const count = document.createElement('span');
  count.className = 'article-toc-count';
  count.textContent = headings.length + '項目';
  summary.append(count);
  const nav = document.createElement('nav');
  nav.className = 'article-toc-nav';
  nav.setAttribute('aria-label', '本文の目次');
  const list = document.createElement('ul');
  nav.append(list);
  toc.append(summary, nav);

  // A few older imported articles skip back and forth between heading levels.
  // When the first heading is not a root-level heading, leave the guide flat.
  const levels = headings.map(h => Number(h.tagName[1]));
  const base = Math.min(...levels);
  const useHierarchy = levels[0] === base;
  const stack = [{ level: base, list }];
  headings.forEach((heading, index) => {
    if (!heading.id) {
      let candidate = 'journal-heading-' + (index + 1);
      while (document.getElementById(candidate)) candidate += '-';
      heading.id = candidate;
    }
    const level = useHierarchy ? levels[index] : base;
    while (stack.length > 1 && level < stack.at(-1).level) stack.pop();
    if (level > stack.at(-1).level && stack.at(-1).list.lastElementChild) {
      const child = document.createElement('ul');
      stack.at(-1).list.lastElementChild.append(child);
      stack.push({ level, list: child });
    }
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.setAttribute('href', '#' + encodeURIComponent(heading.id));
    link.textContent = heading.textContent.replace(/\s+/g, ' ').trim();
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      // Keep native fragment navigation/history. Focus follows the link for
      // keyboard/screen-reader readers without adding headings to tab order.
      if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    });
    item.append(link);
    stack.at(-1).list.append(item);
  });
  body.before(toc);

  const back = document.createElement('a');
  back.href = '#article-toc';
  back.className = 'article-toc-return';
  back.setAttribute('aria-label', '本文の目次に戻る');
  back.innerHTML = '<span aria-hidden="true" class="article-toc-return-arrow">↑</span><span class="article-toc-return-label">目次へ</span>';
  back.hidden = true;
  body.after(back);

  // Keep the small return link in the gutter, and away from footer controls.
  // Opening the figure viewer (a native modal dialog) stays fully independent.
  const footer = document.querySelector('.site-footer');
  let frame = 0;
  const update = () => {
    frame = 0;
    const viewportHeight = window.visualViewport?.height || window.innerHeight;
    const footerClear = !footer || footer.getBoundingClientRect().top > viewportHeight - 110;
    back.hidden = !(toc.getBoundingClientRect().bottom < -12 && footerClear);
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update) };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('pageshow', schedule);
  window.addEventListener('load', schedule);
  window.visualViewport?.addEventListener('resize', schedule, { passive: true });
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(schedule);
    observer.observe(toc);
    observer.observe(body);
  }
  toc.addEventListener('toggle', schedule);
  back.addEventListener('click', event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    toc.open = true;
    // Fragment navigation resets focus to the non-focusable details target.
    // Restore the summary focus after the browser performs its native jump.
    setTimeout(() => summary.focus({ preventScroll: true }), 0);
  });
  schedule();
})();
