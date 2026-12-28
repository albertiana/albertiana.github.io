(() => {
  'use strict';
  const ID = 'G-RHHYCGDED6';
  const KEY = 'okakita-lab-analytics-consent-v1';
  const english = document.documentElement.lang.toLowerCase().startsWith('en');
  const texts = english ? {
    label: 'Analytics settings', title: 'Website analytics',
    description: 'Cloudflare Web Analytics measures aggregate traffic without analytics cookies. Google Analytics separately collects usage data and may set analytics cookies only if you allow it. You can change your Google Analytics choice anytime.',
    allow: 'Allow analytics', deny: 'Decline', close: 'Close',
    more: 'Google’s data practices', cfMore: 'Cloudflare analytics', current: 'Google Analytics: ',
    allowed: 'allowed', denied: 'declined', unknown: 'not yet selected'
  } : {
    label: 'アクセス解析の設定', title: 'アクセス解析について',
    description: 'Cloudflare Web AnalyticsでCookieを使わずに閲覧状況を集計します。Google Analyticsは許可された場合のみ、利用状況をGoogleに送り、解析用Cookieを使用します。Google Analyticsの設定はいつでも変更できます。',
    allow: '許可する', deny: '許可しない', close: '閉じる',
    more: 'Googleのデータ利用', cfMore: 'Cloudflareのアクセス解析', current: 'Google Analyticsの設定：',
    allowed: '許可', denied: '不許可', unknown: '未選択'
  };
  const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  let choice = read();
  let loaded = false;
  const disableKey = 'ga-disable-' + ID;
  window[disableKey] = choice !== 'yes';
  function loadAnalytics() {
    window[disableKey] = false;
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function() { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied'
    });
    window.gtag('js', new Date());
    let referrer = '';
    try { if (document.referrer) { const r = new URL(document.referrer); referrer = r.origin === location.origin ? r.origin + r.pathname : r.origin + '/'; } } catch {}
    window.gtag('config', ID, {
      allow_google_signals: false, allow_ad_personalization_signals: false,
      page_location: location.origin + location.pathname,
      page_referrer: referrer
    });
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(tag);
  }
  function removeAnalyticsCookies() {
    for (const pair of document.cookie.split(';')) {
      const name = pair.split('=')[0].trim();
      if (!/^_ga($|_)/.test(name)) continue;
      document.cookie = name + '=; Max-Age=0; path=/; SameSite=Lax';
      document.cookie = name + '=; Max-Age=0; path=/; domain=' + location.hostname + '; SameSite=Lax';
    }
  }
  if (choice === 'yes') loadAnalytics();
  const create = (tag, cls, content) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (content) el.textContent = content;
    return el;
  };
  const wrapper = create('div', 'analytics-preferences');
  const settings = create('button', 'analytics-settings-link', texts.label);
  settings.type = 'button';
  wrapper.append(settings);
  document.body.append(wrapper);

  const panel = create('section', 'analytics-panel');
  panel.setAttribute('role', 'region');
  panel.setAttribute('aria-labelledby', 'analytics-panel-title');
  panel.hidden = true;
  const title = create('h2', '', texts.title);
  title.id = 'analytics-panel-title';
  const desc = create('p', '', texts.description);
  const privacy = create('a', 'analytics-policy', texts.more);
  privacy.href = 'https://policies.google.com/technologies/partner-sites?hl=' + (english ? 'en' : 'ja');
  privacy.rel = 'noopener noreferrer';
  privacy.target = '_blank';
  const cloudflarePrivacy = create('a', 'analytics-policy', texts.cfMore);
  cloudflarePrivacy.href = 'https://developers.cloudflare.com/web-analytics/about/';
  cloudflarePrivacy.rel = 'noopener noreferrer';
  cloudflarePrivacy.target = '_blank';
  const policies = create('div', 'analytics-policies');
  policies.append(privacy, document.createTextNode(' ・ '), cloudflarePrivacy);
  const state = create('p', 'analytics-state');
  const buttons = create('div', 'analytics-actions');
  const yes = create('button', 'analytics-choice', texts.allow);
  const no = create('button', 'analytics-choice', texts.deny);
  const close = create('button', 'analytics-close', texts.close);
  for (const button of [yes,no,close]) button.type = 'button';
  buttons.append(yes,no,close);
  panel.append(title, desc, policies, state, buttons);
  document.body.append(panel);
  const refresh = () => { state.textContent = texts.current + (choice === 'yes' ? texts.allowed : choice === 'no' ? texts.denied : texts.unknown); };
  function choose(value) {
    choice = value;
    try { localStorage.setItem(KEY, value); } catch {}
    if (value === 'yes') {
      loadAnalytics();
    } else {
      window[disableKey] = true;
      removeAnalyticsCookies();
    }
    refresh();
    panel.hidden = true;
    settings.setAttribute('aria-expanded','false');
  }
  function openPanel() {
    refresh();
    panel.hidden = false;
    settings.setAttribute('aria-expanded','true');
  }
  settings.setAttribute('aria-expanded','false');
  settings.addEventListener('click', () => { if (panel.hidden) openPanel(); else { panel.hidden = true; settings.setAttribute('aria-expanded','false'); } });
  yes.addEventListener('click', () => choose('yes'));
  no.addEventListener('click', () => choose('no'));
  close.addEventListener('click', () => { panel.hidden = true; settings.setAttribute('aria-expanded','false'); });
  if (choice !== 'yes' && choice !== 'no') openPanel();
})();
