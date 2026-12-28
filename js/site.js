/* TheNyala's connections to outside services, for advertising (2026-12-11): the forms' delivery, where each visitor came
   from, and the ad and analytics tags with the visitor's consent. Every page that has a form or should be measured loads
   this file first. Fill in SETTINGS to switch each part on; an empty value leaves that part off.
   - formEndpoint: where the booking intake and the contact form are sent: the nyala-submit Supabase Edge Function
     (supabase/functions/nyala-submit, 2026-12-28), which checks each form, saves it in the nyala_intakes /
     nyala_messages tables and emails the reader. Each form goes with its name and where the visitor came from. No
     Supabase key is ever put in this site (see DESIGN.md, 2026-12-28). While it is empty the forms behave as they did
     before: the thank-you shows but nothing is sent.
   - metaPixelId: the Meta (Facebook and Instagram) Pixel ID, digits only.
   - googleTagId: the Google tag ID, like G-XXXXXXXXXX (Google Analytics 4, and Google Ads through it).
   The tags load only after the visitor accepts them in the consent bar (css/site.css), as the privacy policy says
   (privacy.html); the choice is kept in this browser, and the privacy page can reopen it. Events sent, when allowed:
   page view; view_offerings (the Offerings plate comes into view: Meta ViewContent); begin_booking (the booking page
   opens: Meta InitiateCheckout); booking_sent (the intake is delivered: Meta Lead, Google generate_lead); message_sent
   (the contact form is delivered: Meta Contact, Google generate_lead). */
(() => {
  'use strict';
  const SETTINGS = {
    formEndpoint: 'https://uajmxaptkmtwjrerfjcw.supabase.co/functions/v1/nyala-submit',
    metaPixelId: '',
    googleTagId: '',
  };

  const store = (kind, key, value) => { // storage can be missing or blocked (private windows): never let that break a page
    try {
      const s = window[kind];
      if (value === undefined) return s.getItem(key);
      if (value === null) s.removeItem(key); else s.setItem(key, value);
    } catch { return null; }
    return null;
  };

  // ----- where the visitor came from: the first ad or link of this visit, sent with each form so the reader can see it
  const SOURCE_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid'];
  const query = new URLSearchParams(location.search);
  if (SOURCE_KEYS.some(k => query.has(k)) || !store('sessionStorage', 'nyala-source')) {
    const source = { landing_page: location.pathname + location.search, referrer: document.referrer || 'direct' };
    SOURCE_KEYS.forEach(k => { if (query.has(k)) source[k] = query.get(k).slice(0, 200); });
    store('sessionStorage', 'nyala-source', JSON.stringify(source));
  }
  const source = () => { try { return JSON.parse(store('sessionStorage', 'nyala-source') || '{}'); } catch { return {}; } };

  // ----- the forms' delivery
  // A refusal the visitor can act on (too many forms, a field the function didn't accept) carries the function's own
  // words in error.message; anything else (no connection, the service down) has none, and the forms say so plainly.
  async function send(form, data) {
    if (!SETTINGS.formEndpoint) {
      console.warn('TheNyala: no form endpoint is set in js/site.js, so this was not sent.', data);
      return { sent: false };
    }
    const response = await fetch(SETTINGS.formEndpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ form, fields: data, source: source() }),
    });
    if (!response.ok) {
      let said = '';
      if (response.status === 400 || response.status === 429) { try { said = (await response.json()).error || ''; } catch { /* no words */ } }
      const error = new Error(said); error.status = response.status; throw error;
    }
    return { sent: true };
  }

  // ----- the ad and analytics tags, with consent
  const wantsTags = Boolean(SETTINGS.metaPixelId || SETTINGS.googleTagId);
  let loaded = false;
  function load() {
    if (loaded || !wantsTags) return;
    loaded = true;
    if (SETTINGS.metaPixelId) { // Meta's standard Pixel loader
      const f = window, n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n;
      n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
      const s = document.createElement('script'); s.async = true; s.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.append(s);
      f.fbq('init', SETTINGS.metaPixelId); f.fbq('track', 'PageView');
    }
    if (SETTINGS.googleTagId) {
      const s = document.createElement('script'); s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(SETTINGS.googleTagId)}`;
      document.head.append(s);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date()); window.gtag('config', SETTINGS.googleTagId);
    }
  }
  const EVENTS = {
    view_offerings: d => [['ViewContent', { content_name: 'Offerings' }], ['view_item_list', { item_list_name: 'Offerings' }]],
    begin_booking: d => [['InitiateCheckout', { content_name: d.reading || 'Not chosen yet' }], ['begin_booking', { reading: d.reading || '' }]],
    booking_sent: d => [['Lead', { content_name: d.reading || '' }], ['generate_lead', { form: 'intake', reading: d.reading || '' }]],
    message_sent: () => [['Contact', {}], ['generate_lead', { form: 'contact' }]],
  };
  function track(name, data = {}) {
    if (!loaded || !EVENTS[name]) return;
    const [[metaName, metaData], [googleName, googleData]] = EVENTS[name](data);
    if (window.fbq) window.fbq('track', metaName, metaData);
    if (window.gtag) window.gtag('event', googleName, googleData);
  }

  // the consent bar: shown until the visitor chooses, when a tag is set up
  const CHOICE = 'nyala-consent';
  function bar() {
    if (!wantsTags || document.querySelector('.consent')) return;
    const privacy = new URL('privacy.html', document.baseURI).href;
    const el = document.createElement('section');
    el.className = 'consent'; el.setAttribute('aria-label', 'Cookie choice');
    el.innerHTML = '<p>May we use cookies to see which of our ads bring visitors here? Nothing is shared until you say yes. '
      + `<a href="${privacy}">Privacy policy</a></p><div class="consent-actions"><button type="button" data-choice="denied">No thanks</button>`
      + '<button type="button" data-choice="granted" class="consent-yes">Yes, that’s fine</button></div>';
    el.addEventListener('click', e => {
      const choice = e.target.closest('[data-choice]')?.dataset.choice;
      if (!choice) return;
      store('localStorage', CHOICE, choice);
      el.remove();
      if (choice === 'granted') { load(); document.dispatchEvent(new Event('nyala-consent')); }
    });
    document.body.append(el);
  }
  function choose() { store('localStorage', CHOICE, null); bar(); } // the privacy page's "Change your cookie choice"

  if (wantsTags) {
    if (store('localStorage', CHOICE) === 'granted') load();
    else if (store('localStorage', CHOICE) !== 'denied') {
      if (document.body) bar(); else document.addEventListener('DOMContentLoaded', bar);
    }
  }

  // the page events this file can see for itself
  const once = (el, name) => {
    if (!el || !('IntersectionObserver' in window)) return;
    let done = false;
    const fire = () => { if (!done && loaded) { done = true; track(name); } };
    new IntersectionObserver((entries, o) => { if (entries.some(en => en.isIntersecting)) { fire(); if (done) o.disconnect(); } }, { threshold: .3 }).observe(el);
    document.addEventListener('nyala-consent', fire);
  };
  document.addEventListener('DOMContentLoaded', () => {
    once(document.getElementById('readings'), 'view_offerings');
    if (document.getElementById('intake')) {
      const begin = () => track('begin_booking', { reading: { tarot: 'Digital Tarot Reading', chart: 'Birth Chart Reading', combo: 'Birth Chart + Tarot Reading' }[query.get('reading')] });
      if (loaded) begin(); else document.addEventListener('nyala-consent', begin, { once: true });
    }
  });

  window.NyalaSite = { settings: SETTINGS, send, track, source, chooseCookies: choose };
})();
