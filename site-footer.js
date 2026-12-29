/* The pre-commit hook updates the site date for public content changes. */
(() => {
  const updated = '2026-12-29';
  const date = new Date(updated + 'T00:00:00+09:00');
  const english = document.documentElement.lang.toLowerCase().startsWith('en');
  const formatted = new Intl.DateTimeFormat(english ? 'en-GB' : 'ja-JP', {
    year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Tokyo'
  }).format(date);
  for (const row of document.querySelectorAll('.site-updated')) {
    const time = row.querySelector('time');
    if (!time) continue;
    time.dateTime = updated;
    time.textContent = formatted;
    row.hidden = false;
  }
})();
