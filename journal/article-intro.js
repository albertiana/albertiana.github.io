// Display the editable introduction from the same metadata used by the archive.
// No duplicated article text: editing or clearing it in the journal editor
// automatically updates the article's introductory paragraph, too.
(() => {
  'use strict';
  const intro = document.querySelector('meta[name="journal-intro"]')?.content.trim();
  const top = document.querySelector('.article-top');
  if (!intro || !top || top.querySelector('.article-intro')) return;
  const paragraph = document.createElement('p');
  paragraph.className = 'article-intro';
  paragraph.textContent = intro;
  top.append(paragraph);
})();
