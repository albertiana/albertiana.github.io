/* Reveal a contact address only in response to a visitor's action. */
(() => {
  const english = document.documentElement.lang.toLowerCase().startsWith('en');
  const labels = english
    ? {show:'Show email address', hide:'Hide email address', copied:'Copied.', selected:'Email selected. Please copy it manually.'}
    : {show:'メールアドレスを表示', hide:'メールアドレスを非表示', copied:'コピーしました。', selected:'アドレスを選択しました。手動でコピーしてください。'};
  for (const widget of document.querySelectorAll('[data-email-widget]')) {
    const toggle = widget.querySelector('[data-email-toggle]');
    const panel = widget.querySelector('[data-email-panel]');
    const link = widget.querySelector('[data-email-address]');
    const copy = widget.querySelector('[data-email-copy]');
    const status = widget.querySelector('[data-email-status]');
    if (!toggle || !panel || !link || !copy || !status) continue;
    let address = '';
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      const open = panel.hidden;
      if (open) {
        address = String.fromCharCode(105,107,107,111,95,111,107,64,100,103,110,46,111,107,97,45,112,117,46,97,99,46,106,112);
        link.textContent = address;
        link.href = 'mailto:' + address;
        panel.hidden = false;
        toggle.textContent = labels.hide;
      } else {
        panel.hidden = true;
        link.removeAttribute('href');
        link.textContent = '';
        address = '';
        toggle.textContent = labels.show;
        status.textContent = '';
      }
      toggle.setAttribute('aria-expanded', String(open));
    });
    copy.addEventListener('click', async () => {
      if (!address) return;
      try {
        await navigator.clipboard.writeText(address);
        if (!panel.hidden) status.textContent = labels.copied;
      } catch (error) {
        if (panel.hidden) return;
        const selection = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(link);
        selection.removeAllRanges();
        selection.addRange(range);
        status.textContent = labels.selected;
      }
    });
  }
})();
