// Expire event notices after the last day in Japan (UTC+09:00).
(() => {
  const section = document.getElementById('news');
  if (!section) return;
  const today = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
  const events = Array.from(section.querySelectorAll('[data-end]'));
  for (const event of events) event.hidden = event.dataset.end < today;
  section.hidden = Array.from(section.querySelectorAll(".lab-news-list > li")).every(item => item.hidden);
})();
