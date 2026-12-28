(() => {
  /* ---------- Booking intake form, one step at a time ---------- */
  // Fields follow the client's intake spec: each reading shows only what it needs (elements carry data-for="<keys>"),
  // and fields a reading doesn't need are disabled so they're neither validated nor sent. The Digital Tarot Reading has
  // three formats: one question or three (key "tarot", with data-q picking the question fields), sent as a PDF with an
  // audio recording, or the live 30-minute session (key "session").
  // The form is shown a step at a time (.step): Your reading, About you, then the steps the reading needs
  // (data-step-for: Your birth chart, Your questions, Your reading date), then Check your answers, which lists every answer
  // with a way back to change it, and Payment, which comes before sending. Continue checks only the step in view. The progress line above the sheet names the
  // steps; steps already reached can be revisited from it.
  // A card's "Choose this reading" button on the home page links here with ?reading=tarot|chart|combo, which preselects
  // that reading (the older ?reading=session still works).
  const form = document.getElementById('intake');
  const sheet = form.closest('.sheet');
  const summary = document.getElementById('form-summary');
  const readingError = document.getElementById('reading-error');
  const NAMES = { tarot: 'Digital Tarot Reading', chart: 'Birth Chart Reading', combo: 'Birth Chart + Tarot Reading' };
  const FORMATS = { one: 'One question (PDF and audio)', three: 'Three questions (PDF and audio)', session: 'Live 30-minute session' };
  // the line under "Begin your reading" follows the chosen reading (same words as its plate on the home page)
  const PANE = {
    tarot: 'Digital Tarot Reading: one or three questions, sent as a PDF with an audio recording, or a live 30-minute session by video call.',
    chart: 'Birth Chart Reading: your natal chart, read from the moment you were born and sent as a PDF with an audio recording.',
    combo: 'Birth Chart + Tarot Reading: your chart and the cards together, in a live session of 60 to 70 minutes by video call.',
  };
  const STEP_NAMES = { reading: 'Your reading', about: 'About you', chart: 'Your birth chart', questions: 'Your questions', date: 'Your date', check: 'Check', pay: 'Payment' };
  const paneSub = document.getElementById('pane-sub');

  // Each message names what's missing and how to put it right
  const MESSAGES = {
    name: 'Please enter the name you would like your reader to use.',
    email: ['Please enter your email address so your reader can confirm the details with you.', 'That email address looks incomplete. Check it has an @ and a domain, like name@example.com.'],
    dob: ['Please enter your date of birth.', 'Your date of birth can\'t be in the future. Please check the year.'],
    birth_time: 'Please enter your birth time. If you\'re not sure, give your best guess and set the confidence low.',
    birthplace: 'Please enter where you were born: city, region and country.',
    reason: 'Please share your main reason for booking, even in a sentence.',
    situation: 'Please describe your current situation, even briefly.',
    question: 'Please write your question.',
    question_1: 'Please write your first question.', question_2: 'Please write your second question.', question_3: 'Please write your third question.',
    questions: 'Please write the questions you\'d like to bring.',
    areas: 'Please choose at least one area to explore.',
    preferred_date: 'Please choose a preferred date for your reading.',
  };

  const PAY = window.NYALA_PAY;
  const steps = [...form.querySelectorAll('.step')];
  const tried = new Set(); // steps the visitor has tried to leave: their errors show, then update live

  // ----- which fields and steps belong to the chosen reading and tarot format
  const keyNow = () => {
    const picked = form.querySelector('[name=reading]:checked');
    if (!picked) return '';
    return picked.value === 'tarot' && form.querySelector('[name=tarot_format]:checked').value === 'session' ? 'session' : picked.value;
  };
  const stepApplies = (step, key = keyNow()) => !step.dataset.stepFor || (!!key && step.dataset.stepFor.split(' ').includes(key));
  // a field is off when its part of the form is hidden for this reading, or its whole step isn't needed
  const isOff = el => !!el.closest('[data-for][hidden], [data-q][hidden]') || !stepApplies(el.closest('.step'));
  function apply() {
    const picked = form.querySelector('[name=reading]:checked');
    const key = keyNow(), format = form.querySelector('[name=tarot_format]:checked').value;
    if (picked) { paneSub.textContent = PANE[picked.value]; readingError.textContent = ''; }
    form.querySelectorAll('[data-for]').forEach(el => { el.hidden = !key || !el.dataset.for.split(' ').includes(key); });
    form.querySelectorAll('[data-q]').forEach(el => { el.hidden = el.dataset.q !== format; });
    // anything a reading doesn't need is disabled: not validated, not sent
    form.querySelectorAll('.step:not([data-step=reading]) input, .step textarea').forEach(el => { el.disabled = isOff(el); });
    form.querySelectorAll('.chips').forEach(g => { g.nextElementSibling.disabled = isOff(g); });
    form.querySelectorAll('.datepick input').forEach(el => { el.disabled = isOff(el); });
    renderProgress();
    revalidate();
  }
  form.querySelectorAll('[name=reading], [name=tarot_format]').forEach(r => r.addEventListener('change', () => { reached = Math.min(reached, at); apply(); }));

  // ----- birth time confidence readout
  const conf = document.getElementById('conf'), confOut = document.getElementById('conf-out');
  conf.addEventListener('input', () => { confOut.textContent = conf.value; });

  // ----- latest allowed date of birth is today
  const today = new Date(), pad = n => String(n).padStart(2, '0');
  form.querySelector('[name=dob]').max = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;

  // ----- priority chips: the order you tap them is the order of importance; tap again to remove
  form.querySelectorAll('.chips').forEach(group => {
    const order = [];
    const value = Object.assign(document.createElement('input'), { type: 'hidden', name: group.dataset.name });
    group.after(value);
    const render = () => {
      group.querySelectorAll('button').forEach(b => {
        const i = order.indexOf(b);
        b.setAttribute('aria-pressed', i > -1);
        if (i > -1) { b.dataset.rank = i + 1; b.setAttribute('aria-label', `${b.textContent}, choice ${i + 1}`); }
        else { delete b.dataset.rank; b.removeAttribute('aria-label'); }
      });
      value.value = order.map((b, i) => `${i + 1}. ${b.textContent}`).join('; ');
      revalidate();
    };
    group.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      const i = order.indexOf(b); i > -1 ? order.splice(i, 1) : order.push(b); render();
    }));
    render();
  });

  // ----- preferred date: a month calendar for every reading with tarot in it. The earliest date is tomorrow (the reader
  // prepares from the intake first) and the latest six months ahead; the reader confirms the exact time by email.
  // The value is sent as YYYY-MM-DD. Arrow keys move by day and week, Page Up/Down by month, Home/End to the week's ends.
  const LONG_PARTS = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const LONG = { format: d => LONG_PARTS.formatToParts(d).filter(p => p.type !== 'literal').map(p => p.value).join(' ') }; // "Friday 30 October 2026"
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fromIso = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  form.querySelectorAll('.datepick').forEach(pick => {
    const value = pick.querySelector('input'), days = pick.querySelector('.datepick-days'), title = pick.querySelector('.datepick-month');
    const readout = pick.querySelector('.datepick-picked'), [prev, next] = pick.querySelectorAll('.datepick-nav');
    const [num, dayName, monthName] = pick.querySelectorAll('.datepick-show span');
    const min = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    const max = new Date(today.getFullYear(), today.getMonth() + 6, today.getDate());
    const monthOf = d => new Date(d.getFullYear(), d.getMonth(), 1);
    const MONTH = new Intl.DateTimeFormat('en-GB', { month: 'long' }), WEEKDAY = new Intl.DateTimeFormat('en-GB', { weekday: 'long' });
    // weeks start on the visitor's usual first day (Monday or Sunday, from their browser's region)
    const loc = new Intl.Locale(navigator.language || 'en-GB'), info = (loc.getWeekInfo ? loc.getWeekInfo() : loc.weekInfo) || { firstDay: 1 };
    const weekStart = info.firstDay % 7; // 0 = Sunday … 6 = Saturday
    const SHORT = new Intl.DateTimeFormat('en-GB', { weekday: 'short' });
    pick.querySelector('.datepick-week').innerHTML = [...Array(7)].map((_, i) => `<span>${SHORT.format(new Date(2026, 0, 4 + (weekStart + i) % 7)).slice(0, 2)}</span>`).join(''); // 4 Jan 2026 is a Sunday
    let view = monthOf(min), chosen = '', focusDay = min;
    function render() {
      title.innerHTML = `${MONTH.format(view)} <span>${view.getFullYear()}</span>`;
      const y = view.getFullYear(), m = view.getMonth(), lead = (view.getDay() - weekStart + 7) % 7;
      let html = '<span></span>'.repeat(lead);
      for (let d = 1, n = new Date(y, m + 1, 0).getDate(); d <= n; d++) {
        const day = new Date(y, m, d), key = iso(day);
        html += `<button type="button" data-iso="${key}" aria-label="${LONG.format(day)}" aria-pressed="${key === chosen}" tabindex="${key === iso(focusDay) ? 0 : -1}"${day < min || day > max ? ' disabled' : ''}${key === iso(today) ? ' class="is-today"' : ''}>${d}</button>`;
      }
      days.innerHTML = html;
      prev.disabled = view <= monthOf(min); next.disabled = view >= monthOf(max);
      if (!days.querySelector('[tabindex="0"]:not(:disabled)')) { const b = days.querySelector('button:not(:disabled)'); if (b) b.tabIndex = 0; } // one tab stop per month
    }
    const show = d => { focusDay = d < min ? min : d > max ? max : d; view = monthOf(focusDay); render(); days.querySelector(`[data-iso="${iso(focusDay)}"]`).focus(); };
    prev.addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); render(); });
    next.addEventListener('click', () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); render(); });
    days.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      chosen = value.value = b.dataset.iso;
      const day = fromIso(chosen);
      readout.textContent = `Chosen: ${LONG.format(day)}`; // for screen readers; the panel shows it large
      num.textContent = day.getDate(); dayName.textContent = WEEKDAY.format(day); monthName.textContent = `${MONTH.format(day)} ${day.getFullYear()}`;
      pick.classList.add('has-date');
      show(day);
      revalidate();
    });
    days.addEventListener('keydown', e => {
      const b = e.target.closest('button'); if (!b) return;
      const d = fromIso(b.dataset.iso), step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      let to;
      if (step) to = new Date(d.getFullYear(), d.getMonth(), d.getDate() + step);
      else if (e.key === 'PageUp' || e.key === 'PageDown') { // the same day next or last month, or that month's last day
        const t = new Date(d.getFullYear(), d.getMonth() + (e.key === 'PageUp' ? -1 : 1), 1);
        to = new Date(t.getFullYear(), t.getMonth(), Math.min(d.getDate(), new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate()));
      } else if (e.key === 'Home' || e.key === 'End') {
        const off = (d.getDay() - weekStart + 7) % 7;
        to = new Date(d.getFullYear(), d.getMonth(), d.getDate() + (e.key === 'Home' ? -off : 6 - off));
      }
      if (to) { e.preventDefault(); show(to); }
    });
    render();
  });


  // ----- validation, within one step (or the whole form when sending)
  const errorFor = el => { // one message slot per field (the three questions share one)
    const host = el.closest('.qlist') || el.closest('.field');
    let e = host.querySelector(':scope > .field-error');
    if (!e) host.append(e = Object.assign(document.createElement('p'), { className: 'field-error', id: `field-error-${++errorFor.n}` }));
    return e;
  };
  errorFor.n = 0;
  function problem(el) {
    const v = el.value.trim(), m = MESSAGES[el.name];
    if (el.name === 'email') return !v ? m[0] : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? m[1] : '';
    if (el.name === 'dob') return !v ? m[0] : v > el.max ? m[1] : '';
    if (el.name === 'pay_reference') return v || el.required ? PAY.wrongReference(v) : '';
    return el.required && !v ? m : '';
  }
  function validate(scope, moveFocus) {
    let first = null, count = 0;
    if (scope.contains(form.querySelector('[name=reading]')) && !form.querySelector('[name=reading]:checked')) {
      readingError.textContent = 'Please choose a reading first.';
      count++; first = form.querySelector('[name=reading]');
    }
    scope.querySelectorAll('input[required], textarea[required], [name=pay_reference]').forEach(el => {
      const msg = el.disabled ? '' : problem(el), err = errorFor(el);
      if (el.closest('.qlist')) { // the three questions share one message slot
        const slot = el.closest('.qlist'); if (!slot._msgs) slot._msgs = {};
        slot._msgs[el.name] = msg; err.textContent = Object.values(slot._msgs).find(Boolean) || '';
      } else err.textContent = msg;
      el.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (msg) { el.setAttribute('aria-describedby', err.id); count++; first ??= el; } else el.removeAttribute('aria-describedby');
    });
    scope.querySelectorAll('.chips').forEach(group => {
      const hidden = group.nextElementSibling, err = errorFor(group);
      const msg = !hidden.disabled && !hidden.value ? MESSAGES.areas : '';
      err.textContent = msg; group.classList.toggle('is-invalid', !!msg);
      if (msg) { count++; first ??= group.querySelector('button'); }
    });
    scope.querySelectorAll('.datepick').forEach(pick => {
      const value = pick.querySelector('input'), err = errorFor(pick);
      const msg = !value.disabled && !value.value ? MESSAGES.preferred_date : '';
      err.textContent = msg; pick.classList.toggle('is-invalid', !!msg);
      if (msg) { count++; first ??= pick.querySelector('.datepick-days [tabindex="0"]'); }
    });
    summary.textContent = count ? `${count === 1 ? 'One detail is missing or needs' : `${count} details are missing or need`} a look. They’re marked above.` : '';
    if (moveFocus && first) first.focus();
    return !count;
  }
  function revalidate() { const step = steps.find(s => !s.hidden); if (step && tried.has(step)) validate(step, false); }
  form.addEventListener('input', e => { if (e.target.matches('input, textarea')) revalidate(); });

  // ----- the steps
  const progress = document.querySelector('.progress');
  const progressSteps = progress.querySelector('.progress-steps'), progressNow = progress.querySelector('.progress-now');
  const back = form.querySelector('.step-back'), next = form.querySelector('.step-next'), send = form.querySelector('.step-send');
  const navNote = form.querySelector('.step-nav-note'); // step one's reassurance, in the place Back takes on later steps
  let at = 0, reached = 0; // the step in view, and the furthest step reached (every step up to it can be revisited)
  const sequence = () => steps.filter(s => stepApplies(s));
  function renderProgress() {
    const seq = sequence();
    at = Math.min(at, seq.length - 1); reached = Math.min(reached, seq.length - 1);
    progressSteps.innerHTML = seq.map((s, i) => {
      const name = STEP_NAMES[s.dataset.step], state = i < at ? 'done' : i === at ? 'now' : 'ahead';
      return `<li class="is-${state}"${i === at ? ' aria-current="step"' : ''}><button type="button" data-goto="${i}"${i > reached || i === at ? ' disabled' : ''}>`
        + `<span class="sr-only">Step ${i + 1} of ${seq.length}: </span>${name}${i < at ? '<span class="sr-only"> (done)</span>' : ''}</button></li>`;
    }).join('');
    progressNow.textContent = `Step ${at + 1} of ${seq.length} · ${STEP_NAMES[seq[at].dataset.step]}`;
    progress.style.setProperty('--n', seq.length); // the line runs between the first and last points
    progress.style.setProperty('--done', seq.length > 1 ? at / (seq.length - 1) : 0);
  }
  progressSteps.addEventListener('click', e => { const b = e.target.closest('[data-goto]'); if (b && !b.disabled) show(+b.dataset.goto); });
  function show(i, { focus = true } = {}) {
    const seq = sequence();
    at = Math.max(0, Math.min(i, seq.length - 1)); reached = Math.max(reached, at);
    steps.forEach(s => { s.hidden = s !== seq[at]; });
    const last = at === seq.length - 1;
    back.hidden = at === 0; navNote.hidden = at !== 0; next.hidden = last; send.hidden = !last;
    summary.textContent = '';
    if (seq[at].dataset.step === 'check') buildCheck();
    if (seq[at].dataset.step === 'pay') buildPay();
    keepDraft();
    renderProgress();
    if (focus) {
      seq[at].querySelector('.step-title').focus({ preventScroll: true });
      const top = sheet.getBoundingClientRect().top;
      if (top < 0 || top > innerHeight * .5) document.querySelector('.progress').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
  }
  next.addEventListener('click', () => {
    const step = sequence()[at];
    tried.add(step);
    if (validate(step, true)) show(at + 1);
  });
  back.addEventListener('click', () => show(at - 1));

  // ----- Check and send: every answer, grouped by step, each group with a way back to change it
  const LONG_DATE = d => LONG.format(fromIso(d));
  const labelOf = field => {
    const label = field.querySelector('.field-label');
    if (!label) return '';
    const copy = label.cloneNode(true); copy.querySelectorAll('em, output').forEach(n => n.remove());
    return copy.textContent.replace(/\s+out of 10$/, '').replace(/\s+/g, ' ').trim();
  };
  function answersIn(step) {
    const rows = [];
    step.querySelectorAll('.field').forEach(field => {
      if (field.closest('[hidden]:not(.step)') || isOff(field)) return;
      const label = labelOf(field);
      let value = '';
      const range = field.querySelector('input[type=range]'), chips = field.querySelector('.chips'), qlist = field.querySelector('.qlist'), date = field.querySelector('.datepick');
      if (range) value = `${range.value} out of 10`;
      else if (chips) value = chips.nextElementSibling.value;
      else if (qlist) value = [...qlist.querySelectorAll('input')].map((q, i) => q.value.trim() && `${i + 1}. ${q.value.trim()}`).filter(Boolean).join('\n');
      else if (date) value = date.querySelector('input').value ? LONG_DATE(date.querySelector('input').value) : '';
      else {
        const input = field.querySelector('input:not([type=radio]), textarea');
        if (!input) return;
        value = input.type === 'date' && input.value ? LONG_DATE(input.value) : input.value.trim();
      }
      rows.push([label, value]);
    });
    return rows;
  }
  const chosen = () => { // the reading and its format, in the words the reader and the prices use
    const picked = form.querySelector('[name=reading]:checked').value;
    return { reading: NAMES[picked], format: picked === 'tarot' ? FORMATS[form.querySelector('[name=tarot_format]:checked').value] : '' };
  };
  function buildCheck() {
    const list = document.getElementById('check-list'), seq = sequence(), { reading: name, format } = chosen();
    const reading = format ? `${name}, ${format}` : name;
    const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const groups = seq.slice(0, seq.findIndex(s => s.dataset.step === 'check')).map((step, i) => {
      const rows = step.dataset.step === 'reading' ? [['Reading', reading]] : answersIn(step);
      return `<section class="check-group"><div class="check-head"><h3>${STEP_NAMES[step.dataset.step]}</h3>`
        + `<button type="button" class="check-change" data-goto="${i}">Change<span class="sr-only"> ${STEP_NAMES[step.dataset.step].toLowerCase()}</span></button></div><dl>`
        + rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v ? esc(v).replace(/\n/g, '<br>') : '<span class="check-empty">Left blank</span>'}</dd></div>`).join('')
        + '</dl></section>';
    });
    list.innerHTML = groups.join('');
  }
  document.getElementById('check-list').addEventListener('click', e => { const b = e.target.closest('[data-goto]'); if (b) show(+b.dataset.goto); });

  // ----- Payment, before sending: the price and the QR pictures, and the receipt's number, which is required once there is
  // something to pay with. Until then the step says so, and nobody is held up by it.
  function buildPay() {
    const { reading, format } = chosen(), price = PAY.priceOf(reading, format), $ = id => document.getElementById(id);
    $('pay-lead').textContent = price ? 'Pay first, then send your intake. We never see your card or your login.'
      : 'Paying by QR opens soon. For now, send your intake without paying, and your reader will email you the price and how to pay.';
    $('pay-how').textContent = price ? 'Send the exact price from your bank or e-wallet app. If the app has a note or message, put your name in it.'
      : 'Once it opens, you’ll scan one of these with your bank or e-wallet app, then type the number on your receipt below.';
    $('pay-phone').hidden = !price;
    $('pay-reading').textContent = format ? `${reading}, ${format.replace(/\s*\(.*\)$/, '').toLowerCase()}` : reading;
    $('pay-price').textContent = price || 'Price coming soon';
    $('pay-optional').hidden = !!price; form.querySelector('[name=pay_reference]').required = !!price;
    PAY.draw($('pay-methods'), !!price);
  }

  // ----- the answers stay in this tab until they are sent: paying on a phone means leaving for another app, and the browser
  // may reload this page meanwhile. Nothing is kept once the form is sent or the tab is closed.
  const DRAFT = 'nyala-intake';
  const kept = () => [...form.querySelectorAll('input[name]:not([type=hidden]):not([name=company]), textarea[name]')];
  const chipGroups = [...form.querySelectorAll('.chips')], datePicks = [...form.querySelectorAll('.datepick')];
  let sent = false;
  function keepDraft() {
    if (sent) return;
    const draft = { from: location.search, step: sequence()[at].dataset.step, fields: kept().map(el => (el.type === 'radio' ? el.checked : el.value)),
      chips: chipGroups.map(g => [...g.children].map((b, i) => [+b.dataset.rank || 0, i]).filter(([rank]) => rank).sort((a, b) => a[0] - b[0]).map(([, i]) => i)),
      dates: datePicks.map(p => p.querySelector('input').value) };
    try { sessionStorage.setItem(DRAFT, JSON.stringify(draft)); } catch { /* storage blocked: the form works as before */ }
  }
  function dropDraft() { sent = true; try { sessionStorage.removeItem(DRAFT); } catch { /* as above */ } }
  function readDraft() { // null when there is none, or it was kept by another version of this page
    try { const d = JSON.parse(sessionStorage.getItem(DRAFT)); return d && d.fields.length === kept().length && d.chips.length === chipGroups.length && d.dates.length === datePicks.length ? d : null; } catch { return null; }
  }
  function fillFrom(draft) {
    kept().forEach((el, i) => { if (el.type === 'radio') el.checked = draft.fields[i]; else el.value = draft.fields[i]; });
    conf.dispatchEvent(new Event('input'));
    draft.chips.forEach((order, g) => order.forEach(i => chipGroups[g].children[i]?.click()));
    draft.dates.forEach((date, p) => { // turn the calendar to the month, then choose the day, unless it has passed
      for (let month = 0; date && month < 8; month++) {
        const day = datePicks[p].querySelector(`[data-iso="${CSS.escape(date)}"]`);
        if (day) { day.click(); break; }
        datePicks[p].querySelectorAll('.datepick-nav')[1].click();
      }
    });
  }
  ['input', 'change', 'click'].forEach(type => form.addEventListener(type, keepDraft));

  // ----- send
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (at < sequence().length - 1) { next.click(); return; } // Enter in a field moves on rather than sending early
    steps.forEach(s => tried.add(s));
    if (!validate(form, false)) { // something earlier is missing after all: go back to it
      const bad = form.querySelector('[aria-invalid="true"], .chips.is-invalid, .datepick.is-invalid');
      const seq = sequence(), i = seq.findIndex(s => s.contains(bad));
      if (i > -1) { show(i); validate(seq[i], true); }
      return;
    }
    const data = Object.fromEntries(new FormData(form));
    // the live readings (the tarot session and the combined reading) get a video call; the others a PDF with an audio recording
    const live = data.reading === 'combo' || data.tarot_format === 'session';
    const when = data.preferred_date ? LONG.format(fromIso(data.preferred_date)) : '';
    if (data.reading === 'tarot') data.tarot_format = FORMATS[data.tarot_format]; else delete data.tarot_format;
    data.reading = NAMES[data.reading];
    // sent to the reader through js/site.js (the form service set there); the thank-you shows only once it's delivered
    const send = form.querySelector('.step-send');
    if (send.getAttribute('aria-busy') === 'true') return;
    send.setAttribute('aria-busy', 'true'); send.disabled = true;
    const label = send.textContent; send.textContent = 'Sending…';
    summary.textContent = '';
    (window.NyalaSite ? window.NyalaSite.send('intake', data) : Promise.resolve({ sent: false })).then(result => {
      if (result.sent) window.NyalaSite.track('booking_sent', { reading: data.reading });
      dropDraft();
      thank(data, live, when);
    }).catch(err => {
      send.removeAttribute('aria-busy'); send.disabled = false; send.textContent = label;
      summary.textContent = (err.message || 'Your intake couldn’t be sent just now. Check your connection and press Send my intake again; your answers are still here.')
        + (data.pay_reference ? ' If you’ve already paid, there’s no need to pay again.' : '');
    });
  });
  function thank(data, live, when) {
    document.getElementById('thanks-name').textContent = data.name;
    document.getElementById('thanks-reading').textContent = data.reading;
    document.getElementById('thanks-next').textContent = (data.pay_reference ? 'We’ll check your payment first. ' : '') + (live
      ? `Your reader will read it before your session and email you to confirm a time for your video call${when ? ` on your preferred date, ${when}` : ''}.`
      : `Your reader will read it and email you to confirm when your PDF and audio recording will be ready${when ? `, with your preferred date, ${when}, in mind` : ''}.`);
    form.hidden = true;
    progress.classList.add('is-complete');
    progressNow.textContent = 'Intake sent';
    progress.style.setProperty('--done', 1);
    const thanks = document.getElementById('thanks');
    thanks.hidden = false; thanks.focus({ preventScroll: true });
    sheet.scrollIntoView({ block: 'start' });
  }

  // ----- pick up where this tab left off, and preselect from the home page's plate
  const draft = readDraft(), resume = Boolean(draft) && draft.from === location.search;
  if (draft) fillFrom(draft);
  let pre = new URLSearchParams(location.search).get('reading');
  if (pre === 'session') { pre = 'tarot'; if (!resume) form.querySelector('[name=tarot_format][value=session]').checked = true; }
  const preInput = !resume && pre && form.querySelector(`[name=reading][value="${CSS.escape(pre)}"]`);
  if (preInput) preInput.checked = true;
  apply();
  show(resume ? sequence().findIndex(s => s.dataset.step === draft.step) : 0, { focus: false });
  if (at) progress.scrollIntoView({ block: 'start' });
})();
