/* TheNyala's connections to outside services, for advertising (2026-12-11): the forms' delivery, where each visitor came
   from, and the ad and analytics tags with the visitor's consent. Every page that has a form or should be measured loads
   this file first. Fill in SETTINGS to switch each part on; an empty value leaves that part off.
   - formEndpoint: where the booking intake and the contact form are sent: the nyala-submit Supabase Edge Function
     (supabase/functions/nyala-submit, 2026-12-28), which checks each form, saves it in the nyala_intakes /
     nyala_messages tables and emails the reader. Each form goes with its name and where the visitor came from. No
     Supabase key is ever put in this site (see DESIGN.md, 2026-12-28). While it is empty the forms behave as they did
     before: the thank-you shows but nothing is sent.
     Each form also carries a pass from the function (asked for when the visitor starts on a form): it is what stops
     scripts from sending thousands of forms without ever opening the page.
   - recaptchaKey: the public half of the Google reCAPTCHA v3 key (2026-12-29); the secret half is only in Supabase. Google's
     script loads when a visitor starts on a form, not before, and scores how likely it is that they are a person. The
     function decides what to do with the score. Its floating badge is hidden (css/site.css), which Google allows because
     the forms say that they are protected by reCAPTCHA: keep that line.
   - metaPixelId: the Meta (Facebook and Instagram) Pixel ID, digits only.
   - googleTagId: the Google tag ID, like G-XXXXXXXXXX (Google Analytics 4, and Google Ads through it).
   The tags load only after the visitor accepts them in the consent bar (css/site.css), as the privacy policy says
   (privacy.html); the choice is kept in this browser, and the privacy page can reopen it. Events sent, when allowed:
   page view; view_offerings (the Offerings plate comes into view: Meta ViewContent); begin_booking (the booking page
   opens: Meta InitiateCheckout); booking_sent (the intake is delivered: Meta Lead, Google generate_lead); message_sent
   (the contact form is delivered: Meta Contact, Google generate_lead).
   Attribution: where a visit came from is kept for that visit, and sent with the forms. Someone who clicks an ad today and
   books next week is only recognised if they said yes in the consent bar: then their first and latest ad or link are
   remembered in this browser for 90 days. The bar is shown when a tag is set up, or when the visit came from an ad or a
   tagged link. The booking is credited to the latest ad or tagged link, not to the direct visit that followed it. */
(() => {
  'use strict';
  const SETTINGS = {
    formEndpoint: 'https://uajmxaptkmtwjrerfjcw.supabase.co/functions/v1/nyala-submit',
    recaptchaKey: '6LdZzFMuAAAAANru8oHsCzg5AeghT2sOmbJubfJr',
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

  // ----- where the visitor came from
  const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id'];
  const CLICKS = ['fbclid', 'gclid', 'gbraid', 'wbraid', 'msclkid', 'ttclid']; // the ad platforms' own click ids
  const CHOICE = 'nyala-consent', VISIT = 'nyala-source', MEMORY = 'nyala-journey', REMEMBER = 90 * 864e5;
  const query = new URLSearchParams(location.search);
  const parsed = (kind, key) => { try { return JSON.parse(store(kind, key)) || null; } catch { return null; } };
  const agreed = () => store('localStorage', CHOICE) === 'granted';
  const tagged = touch => Boolean(touch && [...UTM, ...CLICKS].some(k => touch[k]));
  const elsewhere = () => { try { return document.referrer && new URL(document.referrer).origin !== location.origin; } catch { return false; } };

  // this visit: how it began. A new ad or tagged link replaces it; so does arriving from another site when all we had was
  // a direct visit. Moving between our own pages changes nothing.
  let visit = parsed('sessionStorage', VISIT), newVisit = false;
  if (!visit || [...UTM, ...CLICKS].some(k => query.has(k)) || (elsewhere() && !tagged(visit) && visit.referrer === 'direct')) {
    newVisit = !visit;
    visit = { landing_page: location.pathname, referrer: elsewhere() ? document.referrer.slice(0, 300) : 'direct', at: new Date().toISOString() };
    UTM.forEach(k => { if (query.get(k)) visit[k] = query.get(k).slice(0, 300); });
    CLICKS.forEach(k => { if (query.get(k)) visit[k] = query.get(k).slice(0, 1000); }); // kept whole: a cut id matches nothing
    store('sessionStorage', VISIT, JSON.stringify(visit));
  }

  // earlier visits, with consent: the first touch, the latest ad or link, and how many visits
  const found = touch => tagged(touch) || (touch && touch.referrer !== 'direct');
  const memory = () => {
    const m = agreed() ? parsed('localStorage', MEMORY) : null;
    return m && m.first && Date.now() - m.seen < REMEMBER ? m : null;
  };
  function remember(counts) {
    if (!agreed()) return;
    const m = memory() || { first: visit, visits: 0 };
    if (counts || !m.visits) m.visits += 1;
    if (found(visit) && (tagged(visit) || !tagged(m.last))) m.last = visit;
    m.seen = Date.now();
    store('localStorage', MEMORY, JSON.stringify(m));
  }
  const forget = () => store('localStorage', MEMORY, null);
  remember(newVisit);

  // what goes with a form: the touch that gets the credit, and the first one if it was another
  function source() {
    const m = memory(), earlier = Boolean(m && m.last && !tagged(visit) && (tagged(m.last) || !found(visit)) && m.last.at !== visit.at);
    const out = { ...(earlier ? m.last : visit), credited_from: earlier ? 'earlier visit' : 'this visit' };
    if (m) { out.visits = m.visits; if (m.first.at !== out.at) out.first = m.first; }
    return out;
  }

  // ----- the forms' delivery
  const pause = ms => new Promise(done => setTimeout(done, ms));
  const ask = (options = {}) => fetch(SETTINGS.formEndpoint, { ...options, signal: AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined });

  // The form's pass: good from 3 seconds to 2 hours after it is given, for one form. Asked for when the visitor starts on
  // the form, so nobody waits for it; a page left open too long gets a new one when it is sent.
  let pass = null, asking = null;
  function getPass() {
    if (pass && Date.now() - pass.at < 100 * 60e3) return Promise.resolve(pass);
    asking = asking || ask().then(async r => {
      if (!r.ok) throw new Error('No pass');
      pass = { value: (await r.json()).pass, at: Date.now() };
      return pass;
    }).finally(() => { asking = null; });
    return asking;
  }

  // Google's reCAPTCHA: a token for one send, which the function shows to Google for the sender's score. When a blocker or a
  // bad connection keeps it away, the form goes without one and the assistant checks it by hand.
  let google = null;
  function getGoogle() {
    google = google || new Promise((done, fail) => {
      const script = document.createElement('script');
      script.src = `https://www.recaptcha.net/recaptcha/api.js?render=${SETTINGS.recaptchaKey}`; // the address without Google's other cookies
      script.onload = () => window.grecaptcha.ready(() => done(window.grecaptcha));
      script.onerror = () => { google = null; script.remove(); fail(new Error('No reCAPTCHA')); };
      document.head.append(script);
    });
    return google;
  }
  const captcha = form => SETTINGS.recaptchaKey
    ? Promise.race([getGoogle().then(g => g.execute(SETTINGS.recaptchaKey, { action: form })), pause(6000).then(() => '')]).catch(() => '')
    : Promise.resolve('');

  // Sends a form, trying again by itself when the service is busy or the pass was refused. A second try with the same pass
  // can't save the form twice. A refusal the visitor can act on carries the function's own words in error.message;
  // anything else (no connection, the service down) has none, and the forms say so plainly.
  async function send(form, data) {
    if (!SETTINGS.formEndpoint) {
      console.warn('TheNyala: no form endpoint is set in js/site.js, so this was not sent.', data);
      return { sent: false };
    }
    for (let tries = 1; ; tries++) {
      let response = null, said = {};
      try {
        const mine = await getPass();
        const [token] = await Promise.all([captcha(form), pause(Math.max(0, 3300 - (Date.now() - mine.at)))]);
        response = await ask({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ form, pass: mine.value, captcha: token, fields: data, source: source() }) });
      } catch { /* no connection: try again below */ }
      if (response) { try { said = await response.json(); } catch { /* no words */ } }
      if (response && response.ok) { pass = null; return { sent: true, code: said.code }; } // code: a booking's, for its payment page
      if (said.code === 'pass') pass = null;
      const passing = !response || response.status >= 500 || said.code === 'pass';
      if (!passing || tries >= 3) throw new Error(response && response.status < 500 ? said.error || '' : '');
      await pause(800 * tries);
    }
  }
  // The payment page (js/pay.js): what a booking's code is for, or, with a reference number, "I've paid"
  async function payment(code, reference) {
    const response = await ask({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ form: 'payment', code, reference }) }).catch(() => null);
    const said = response ? await response.json().catch(() => ({})) : {};
    if (!response || !response.ok) throw Object.assign(new Error(said.error || ''), { status: response ? response.status : 0 });
    return said;
  }
  document.addEventListener('focusin', e => { // the visitor has started on a form
    if (!SETTINGS.formEndpoint || !e.target.closest('#intake, #contact')) return;
    getPass().catch(() => {});
    if (SETTINGS.recaptchaKey) getGoogle().catch(() => {});
  });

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

  // the consent bar: shown until the visitor chooses, when there is something to ask about: a tag is set up, or this visit
  // came from an ad or a tagged link worth remembering
  function bar() {
    if (document.querySelector('.consent')) return;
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
      if (choice === 'granted') { remember(false); load(); document.dispatchEvent(new Event('nyala-consent')); }
      else { forget(); if (loaded) location.reload(); } // a tag already on the page only goes with the page
    });
    document.body.append(el);
  }
  function choose() { store('localStorage', CHOICE, null); bar(); } // the privacy page's "Change your cookie choice"

  if (agreed()) load();
  else if (store('localStorage', CHOICE) !== 'denied' && (wantsTags || tagged(visit))) {
    if (document.body) bar(); else document.addEventListener('DOMContentLoaded', bar);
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

  window.NyalaSite = { settings: SETTINGS, send, payment, track, source, chooseCookies: choose };
})();
