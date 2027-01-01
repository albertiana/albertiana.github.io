/* Read-only enhancement: preserves article source, captions and editor data. */
(() => {
  'use strict';
  const article = document.querySelector('main .article-body');
  const map = document.querySelector('main .contact-page-map');
  const label = map ? '地図' : '図版';
  if ((!article && !map) || typeof HTMLDialogElement === 'undefined' ||
      typeof HTMLDialogElement.prototype.showModal !== 'function') return;
  const images = [...(map || article).querySelectorAll(map ? 'img' : 'figure img')].filter(img =>
    !img.closest('a, button') && img.getAttribute('src'));
  if (!images.length) return;

  const dialog = document.createElement('dialog');
  dialog.className = 'journal-figure-viewer';
  dialog.setAttribute('aria-label', label + 'の拡大表示');
  dialog.innerHTML = `
    <div class="journal-figure-panel">
      <div class="journal-figure-toolbar">
        <span class="journal-figure-heading">${label}</span>
        <button type="button" class="journal-figure-scale" aria-pressed="false">さらに拡大</button>
        <a class="journal-figure-original" target="_blank" rel="noopener noreferrer">画像を開く ↗</a>
        <button type="button" class="journal-figure-close" aria-label="拡大表示を閉じる" autofocus>閉じる <span aria-hidden="true">×</span></button>
      </div>
      <div class="journal-figure-stage" tabindex="0" aria-label="${label}の表示領域">
        <img alt="" decoding="async" referrerpolicy="no-referrer">
      </div>
      <p class="journal-figure-caption" hidden></p>
    </div>`;
  document.body.append(dialog);
  const enlarged = dialog.querySelector('img');
  const stage = dialog.querySelector('.journal-figure-stage');
  const caption = dialog.querySelector('.journal-figure-caption');
  const scale = dialog.querySelector('.journal-figure-scale');
  const original = dialog.querySelector('.journal-figure-original');
  const close = dialog.querySelector('.journal-figure-close');
  let trigger = null;
  let zoomed = false;

  function fit() {
    zoomed = false;
    stage.classList.remove('is-zoomed');
    enlarged.style.removeProperty('width');
    scale.textContent = 'さらに拡大';
    scale.setAttribute('aria-pressed', 'false');
    stage.scrollLeft = stage.scrollTop = 0;
  }

  function show(img, button) {
    const src = img.currentSrc || img.src;
    if (!src) return;
    trigger = button;
    fit();
    enlarged.alt = img.alt || '';
    caption.textContent = img.closest('figure').querySelector('figcaption')?.textContent.trim() || img.alt || '';
    caption.hidden = !caption.textContent;
    caption.id = 'journal-figure-viewer-caption';
    if (!caption.hidden) dialog.setAttribute('aria-describedby', caption.id);
    else dialog.removeAttribute('aria-describedby');
    original.href = src;
    enlarged.src = src;
    scale.disabled = !(enlarged.complete && enlarged.naturalWidth);
    dialog.showModal();
  }

  enlarged.addEventListener('load', () => { scale.disabled = false; });
  enlarged.addEventListener('error', () => { scale.disabled = true; });
  scale.addEventListener('click', () => {
    if (zoomed) { fit(); return; }
    const width = enlarged.getBoundingClientRect().width;
    if (!width) return;
    zoomed = true;
    stage.classList.add('is-zoomed');
    enlarged.style.width = Math.round(Math.max(2 * width, enlarged.naturalWidth)) + 'px';
    scale.textContent = '全体を表示';
    scale.setAttribute('aria-pressed', 'true');
    // Begin near the centre; the enlarged drawing can then be scrolled in either direction.
    stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2;
    stage.scrollTop = (stage.scrollHeight - stage.clientHeight) / 2;
  });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    const button = trigger;
    trigger = null;
    enlarged.removeAttribute('src');
    fit();
    if (button?.isConnected) button.focus({preventScroll:true});
  });
  // Native buttons provide Enter/Space activation and a reliable touch target.
  for (const img of images) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'journal-figure-trigger';
    button.setAttribute('aria-label', label + 'を拡大' + (img.alt ? '：' + img.alt : ''));
    button.setAttribute('aria-haspopup', 'dialog');
    img.replaceWith(button);
    button.append(img);
    const hint = document.createElement('span');
    hint.className = 'journal-figure-hint';
    hint.setAttribute('aria-hidden', 'true');
    hint.textContent = '＋ 拡大';
    button.append(hint);
    button.addEventListener('click', () => show(img, button));
  }
})();
