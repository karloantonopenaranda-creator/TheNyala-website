// The admin page (admin.html): sign in, read bookings and messages, reply, and mark them. Everything comes from the
// nyala-admin function (supabase/functions/nyala-admin), which checks the session each time. What clients wrote is only ever
// put on the page as plain text (see el), never as HTML. The session's code is kept for this tab only and is gone with it.
if (location.pathname.endsWith('.html')) history.replaceState(null, '', location.pathname.slice(0, -5) + location.search + location.hash); // an old link: the address is /admin now
const HERE = ['localhost', '127.0.0.1'].includes(location.hostname); // the practice copy, run by tools/admin-demo.mjs
const API = HERE ? '/practice/nyala-admin' : 'https://uajmxaptkmtwjrerfjcw.supabase.co/functions/v1/nyala-admin';
const $ = id => document.getElementById(id);
const PAY = window.NYALA_PAY; // prices and QR pictures, from js/pay-settings.js

const el = (tag, props = {}, ...inside) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (k === 'onclick') node.addEventListener('click', v); else if (k in node && k !== 'list') node[k] = v; else node.setAttribute(k, v);
  node.append(...inside.filter(x => x !== null && x !== undefined));
  return node;
};

const KINDS = { booking: 'Bookings', message: 'Messages' }; // the booking form's and Contact us's, listed apart
const TABS = { // each tab's name, and what it says when empty: for bookings, then for messages where that differs
  new: ['New', 'Nothing waiting. New bookings show up here by themselves.', 'Nothing waiting. New messages from Contact us show up here by themselves.'],
  payments: ['Payments', 'No payments to check. When a client says they’ve paid, their booking shows up here.'],
  replied: ['Replied', 'Nothing here yet. Mark a booking as replied once you’ve written back.', 'Nothing here yet. Mark a message as replied once you’ve written back.'],
  done: ['Done', 'Nothing here yet. Mark a booking as done once the reading is finished.', 'Nothing here yet. Mark a message as done once there’s nothing left to answer.'],
  held: ['Held', 'Nothing held. A form waits here for you to check when the website isn’t sure a person sent it.'],
  spam: ['Spam', 'No spam.'],
};
const MOVES = { // what can be done from each tab, in the order shown
  new: [['replied', 'Mark as replied'], ['done', 'Mark as done'], ['spam', 'Spam']],
  replied: [['done', 'Mark as done'], ['new', 'Move back to New']],
  done: [['new', 'Move back to New']],
  held: [['new', 'It’s a real client'], ['spam', 'Spam']],
  spam: [['new', 'Not spam']],
};
const ANSWERS = { // book.html's fields, in the order a reader needs them; the database doesn't keep the form's order
  tarot_format: 'Format', preferred_date: 'Preferred date', pronouns: 'Pronouns', dob: 'Date of birth', birth_time: 'Birth time',
  birth_time_confidence: 'How sure of the birth time', birthplace: 'Birthplace', reason: 'Main reason for booking', situation: 'Current situation',
  question: 'Question', question_1: 'Question 1', question_2: 'Question 2', question_3: 'Question 3', questions: 'Questions',
  chart_areas: 'Chart areas, most important first', tarot_areas: 'Tarot areas, most important first', session_areas: 'Areas, most important first',
  focus: 'Wants to focus on', anything_else: 'Anything else',
};

// ----- the session
let session = null;
try { session = sessionStorage.getItem('nyala-admin'); } catch { /* storage blocked: signed in until the page is left */ }
const keep = value => { session = value; try { if (value) sessionStorage.setItem('nyala-admin', value); else sessionStorage.removeItem('nyala-admin'); } catch { /* as above */ } };

class Problem extends Error { constructor(message, status, field) { super(message); this.status = status; this.field = field; } }
async function ask(action, body = {}) {
  let response, said;
  try {
    response = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(session ? { 'X-Nyala-Session': session } : {}) },
      body: JSON.stringify({ action, ...body }), signal: AbortSignal.timeout(20000), credentials: 'omit' });
    said = await response.json();
  } catch { throw new Problem('No connection just now. Check your internet and try again.', 0); }
  if (!response.ok) {
    if (response.status === 401 && session) { signedOut(said.error); }
    throw new Problem(said.error || 'Something went wrong. Please try again.', response.status, said.field);
  }
  return said;
}

// ----- which part of the page shows
function show(id) {
  for (const part of ['login', 'setup', 'oldlink', 'desk']) $(part).hidden = part !== id;
  $('who').hidden = id !== 'desk';
}
const front = id => { show(id); $(id).querySelector('h1').focus({ preventScroll: true }); };
function signedOut(note) { // leaves nothing of a client's on the page
  keep(null);
  for (const part of ['items', 'reader', 'tabs', 'kinds']) $(part).replaceChildren(); open = null; items = []; document.title = 'Sign in — TheNyala';
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  $('login-note').textContent = note || ''; $('login-note').hidden = !note;
  front('login');
}

// a form that waits for its answer: one press at a time, and what went wrong said beside the button
function handle(form, fn) {
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const button = form.querySelector('[type=submit]'), problem = form.querySelector('.problem');
    if (button.getAttribute('aria-busy') === 'true') return;
    button.setAttribute('aria-busy', 'true'); problem.textContent = '';
    form.querySelectorAll('[aria-invalid]').forEach(i => i.removeAttribute('aria-invalid'));
    try { await fn(Object.fromEntries(new FormData(form))); form.reset(); } catch (err) {
      if (!(err instanceof Problem)) throw err;
      problem.textContent = err.message;
      const field = form.elements[err.field || 'code'];
      if (err.field) field.setAttribute('aria-invalid', 'true'); else field.value = '';
      field.focus();
    } finally { button.removeAttribute('aria-busy'); }
  });
}
handle($('login'), async ({ email, password, code }) => { const r = await ask('login', { email, password, code }); keep(r.session); await start(); });

// ----- the setup link: /admin#setup=...
let link = null, secret = null;
async function beginSetup(code) {
  link = code; keep(null);
  history.replaceState(null, '', location.pathname + location.search); // out of the address bar and the history
  let r;
  try { r = await ask('setup', { setup: link }); } catch (err) {
    if (err.status === 410) return front('oldlink');
    $('oldlink').querySelector('h1').textContent = 'The setup page couldn’t open'; $('oldlink').querySelector('p').textContent = err.message + ' Then open your setup link again.';
    return front('oldlink');
  }
  secret = r.secret;
  const otp = `otpauth://totp/${encodeURIComponent('TheNyala:' + r.email)}?secret=${secret}&issuer=TheNyala`;
  $('setup-email').textContent = r.email; $('setup').elements.email.value = r.email;
  $('key').textContent = secret.match(/.{4}/g).join(' '); $('otp-link').href = otp;
  const { default: qrcode } = await import('./vendor/qrcode.js');
  const qr = qrcode(0, 'M'); qr.addData(otp); qr.make();
  const n = qr.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
  svg.setAttribute('viewBox', `0 0 ${n + 8} ${n + 8}`); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Square code to scan with your authenticator app');
  svg.setAttribute('shape-rendering', 'crispEdges'); path.setAttribute('d', d); svg.append(path); $('qr').replaceChildren(svg);
  front('setup');
}
handle($('setup'), async ({ password, code }) => {
  let r;
  try { r = await ask('finish', { setup: link, secret, password, code }); } catch (err) { if (err.status === 410) { front('oldlink'); return; } throw err; }
  keep(r.session); link = secret = null; $('qr').replaceChildren(); $('key').textContent = ''; $('otp-link').removeAttribute('href');
  await start();
});
$('show-password').addEventListener('change', e => { $('setup').elements.password.type = e.target.checked ? 'text' : 'password'; });
$('to-login').addEventListener('click', () => front('login'));
$('logout').addEventListener('click', async () => { try { await ask('logout'); } catch { /* the code is forgotten here either way */ } signedOut('You’ve signed out.'); });

// ----- the desk
let view = 'booking', tab = 'new', items = [], more = false, counts = {}, waiting = {}, open = null; // view: which of KINDS is listed; open: the one being read
const keyOf = i => `${i.kind}-${i.id}`;
const DAY = { day: 'numeric', month: 'long', year: 'numeric' }, TIME = { hour: 'numeric', minute: '2-digit' };
const long = iso => { const d = new Date(iso); return `${d.toLocaleDateString('en-GB', { weekday: 'long', ...DAY })}, ${d.toLocaleTimeString('en-US', TIME).toLowerCase()}`; };
const brief = iso => {
  const d = new Date(iso), now = new Date();
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString('en-US', TIME).toLowerCase();
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(d.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }) });
};
const problem = message => { $('desk-problem').textContent = message || ''; $('desk-problem').hidden = !message; };

async function load({ older = false, quiet = false } = {}) {
  const wanted = tab, kind = view;
  const r = await ask('list', { kind, status: wanted, before: older && items.length ? items.at(-1).created_at : null, quiet });
  if (wanted !== tab || kind !== view) return; // another tab was chosen while this was on its way
  if (quiet && items.length > 50) { // older ones are showing: leave them, and add only what is new on top
    const known = new Set(items.map(keyOf)); items = [...r.items.filter(i => !known.has(keyOf(i)) && i.created_at > items[0].created_at), ...items];
  } else { items = older ? [...items, ...r.items] : r.items; more = r.more; }
  counts = r.counts; waiting = r.waiting; $('who-name').textContent = r.me.name; problem('');
  draw();
}
function draw() {
  const focused = document.activeElement?.closest?.('#items a')?.getAttribute('href');
  const nav = ['kinds', 'tabs'].find(id => $(id).contains(document.activeElement)); // the buttons are made anew: keep the keyboard where it was
  const choice = (name, current, n, waits, onclick) => el('button', { type: 'button', 'aria-current': String(current), onclick }, name, n ? el('span', { className: waits ? 'n waiting' : 'n' }, String(n)) : null);
  $('kinds').replaceChildren(...Object.entries(KINDS).map(([key, name]) => choice(name, key === view, waiting[key], true, () => pick('new', key))));
  $('tabs').replaceChildren(...Object.entries(TABS)
    .filter(([key]) => key !== 'payments' || (view === 'booking' && (PAY.methods.length || counts.payments || tab === key)))
    .map(([key, [name]]) => choice(name, key === tab, counts[key], ['new', 'payments', 'held'].includes(key), () => pick(key))));
  if (nav) $(nav).querySelector('[aria-current="true"]').focus();
  const all = (waiting.booking || 0) + (waiting.message || 0);
  document.title = `${all ? `(${all}) ` : ''}${KINDS[view]} — TheNyala`;
  $('list-about').textContent = 'The website wasn’t sure that a person sent these. Check whether each one is a real client.';
  $('list-about').hidden = tab !== 'held' || !items.length;
  $('items').replaceChildren(...items.map(i => el('li', {}, el('a', { href: `#${keyOf(i)}`, 'aria-current': String(Boolean(open) && keyOf(open) === keyOf(i)) },
    el('b', {}, i.name), el('time', { dateTime: i.created_at }, brief(i.created_at)), i.reading ? el('span', {}, i.reading) : null,
    i.pay_state === 'sent' ? el('span', { className: 'pay-tag' }, 'Payment to check') : i.pay_state === 'paid' ? el('span', { className: 'pay-tag' }, 'Paid') : null))));
  if (focused) $('items').querySelector(`a[href="${focused}"]`)?.focus();
  $('empty').textContent = TABS[tab][view === 'message' ? 2 : 1] || TABS[tab][1]; $('empty').hidden = items.length > 0; $('more').hidden = !more;
}
function turnTo(kind) { // from bookings to messages or back: the other list starts at New, with nothing of this one left
  view = kind; tab = 'new'; items = []; more = false; counts = {};
}
async function pick(key, kind = view) {
  if (kind !== view) {
    turnTo(kind); open = null; drawReader();
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  }
  tab = key; items = []; more = false; draw(); $('empty').hidden = true;
  try { await load(); } catch (err) { if (err.status !== 401) problem(err.message); }
}
$('more').addEventListener('click', () => load({ older: true }).catch(err => { if (err.status !== 401) problem(err.message); }));

// ----- one booking or message
const pretty = (key, v) => {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(v + 'T00:00:00Z');
  if (key === 'preferred_date' && date) return date.toLocaleDateString('en-GB', { weekday: 'long', ...DAY, timeZone: 'UTC' });
  if (key === 'dob' && date) return date.toLocaleDateString('en-GB', { ...DAY, timeZone: 'UTC' });
  if (key === 'birth_time' && /^\d{2}:\d{2}$/.test(v)) return `${new Date(`2000-01-01T${v}:00Z`).toLocaleTimeString('en-US', { ...TIME, timeZone: 'UTC' }).toLowerCase()} (${v})`;
  if (key === 'birth_time_confidence') return `${v} out of 10`;
  if (key.endsWith('_areas')) return v.split('; ').join('\n');
  return v;
};
const answersOf = item => {
  const given = item.answers || {}, extra = Object.keys(given).filter(k => !(k in ANSWERS));
  return [...Object.keys(ANSWERS).filter(k => k in given), ...extra].map(k => [ANSWERS[k] || k.replace(/_/g, ' '), pretty(k, String(given[k]))]);
};
const asText = item => [item.name, item.email, item.reading || 'Message', `Sent ${long(item.created_at)}`, '',
  ...(item.kind === 'booking' ? answersOf(item).map(([k, v]) => `${k}: ${v}`) : [item.message])].join('\n');
const copier = (label, what) => el('button', { type: 'button', className: 'plain', onclick: async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText(what()); b.textContent = 'Copied'; } catch { b.textContent = 'Couldn’t copy'; }
  setTimeout(() => { b.textContent = label; }, 2000);
} }, label);
const replyTo = item => `mailto:${encodeURIComponent(item.email).replace('%40', '@')}?subject=${encodeURIComponent(item.reading ? `Your ${item.reading} with TheNyala` : 'Your message to TheNyala')}&body=${encodeURIComponent(`Hi ${item.name},\r\n\r\n`)}`;

// A booking's payment. The client only says they've paid: it counts once the money is seen in the business's own app.
function payPart(item) {
  const p = item.pay, price = p && PAY.priceOf(item.reading, item.answers?.tarot_format);
  if (!p || (p.state === 'unpaid' && (!price || ['held', 'spam'].includes(item.status)))) return null;
  const act = (state, label, main) => el('button', { type: 'button', className: main ? 'main-button' : 'side-button', onclick: e => markPay(state, e.currentTarget) }, label);
  const row = (k, v) => v ? el('div', {}, el('dt', {}, k), el('dd', {}, v)) : null;
  return el('section', { className: `pay-part is-${p.state}` },
    el('h3', {}, { unpaid: 'Not paid yet', sent: 'Payment to check', paid: 'Paid' }[p.state]),
    p.state === 'sent' ? el('p', {}, 'Look for this payment in your own bank or e-wallet app, by its reference number or the client’s name. Mark it only once you see the money there: a number or a screenshot from the client isn’t proof.') : null,
    p.used_by && p.state !== 'paid' ? el('p', { className: 'pay-warning' }, `Careful: this reference number was also given for ${p.used_by}’s booking.`) : null,
    el('dl', {}, row('Price', price), row('Reference number', p.reference), p.state === 'sent' ? row('Told us', long(p.sent_at)) : null,
      p.state === 'paid' ? row('Checked', `${long(p.paid_at)}, by ${p.paid_by}`) : null),
    el('div', { className: 'pay-acts' },
      ...{ unpaid: [act('paid', 'Mark as paid')], sent: [act('paid', 'Payment received', true), act('unpaid', 'I can’t find it')], paid: [act(p.reference ? 'sent' : 'unpaid', 'Undo')] }[p.state],
      p.state === 'paid' ? null : copier('Copy payment link', () => new URL(`pay#${PAY.showCode(p.code)}`, location.href).href)));
}
async function markPay(state, button) {
  if (button.getAttribute('aria-busy') === 'true') return;
  button.setAttribute('aria-busy', 'true');
  const was = open;
  try {
    const { item } = await ask('pay', { id: was.id, state });
    if (!item) throw new Problem('That one is no longer there. Reload the page to see what is.', 404);
    if (open === was) { open = item; drawReader(); $('reader').querySelector('h2').focus({ preventScroll: true }); }
    await load();
  } catch (err) { button.removeAttribute('aria-busy'); if (err.status !== 401) problem(err.message); }
}

function drawReader() {
  $('desk').classList.toggle('is-open', Boolean(open));
  if (!open) { $('reader').replaceChildren(el('p', { className: 'blank' }, `Choose a ${view} to read it.`)); return; }
  const answers = answersOf(open);
  $('reader').replaceChildren(
    el('button', { type: 'button', className: 'plain back', onclick: () => { location.hash = ''; } }, 'Back to the list'),
    el('h2', { tabIndex: -1 }, open.name),
    el('p', { className: 'reader-sub' }, open.reading || 'Message'),
    el('p', { className: 'reader-sub' }, `Sent ${long(open.created_at)}. ${{ new: 'Not answered yet.', replied: 'Marked as replied.', done: 'Marked as done.', held: 'Held for you to check.', spam: 'Marked as spam.' }[open.status]}`),
    el('p', { className: 'reader-mail' }, el('span', {}, open.email), copier('Copy address', () => open.email), copier('Copy everything', () => asText(open))),
    el('div', { className: 'acts' },
      ['held', 'spam'].includes(open.status) ? null : el('a', { className: open.status === 'new' ? 'main-button' : 'side-button', href: replyTo(open) }, 'Reply by email'),
      ...MOVES[open.status].map(([to, label], i) => el('button', { type: 'button', className: open.status === 'held' && !i ? 'main-button' : 'side-button', onclick: e => move(to, e.currentTarget) }, label))),
    payPart(open) || '',
    open.kind === 'message' ? el('p', { className: 'message' }, open.message)
      : answers.length ? el('dl', {}, ...answers.map(([k, v]) => el('div', {}, el('dt', {}, k), el('dd', {}, v)))) : el('p', { className: 'blank' }, 'No answers came with this booking.'));
}
async function move(status, button) {
  if (button.getAttribute('aria-busy') === 'true') return;
  button.setAttribute('aria-busy', 'true');
  const item = open;
  try {
    const { ok } = await ask('mark', { kind: item.kind, id: item.id, status });
    if (!ok) throw new Problem('That one is no longer there. Reload the page to see what is.', 404);
    if (open === item) { item.status = status; drawReader(); $('reader').querySelector('h2').focus({ preventScroll: true }); }
    await load();
  } catch (err) { button.removeAttribute('aria-busy'); if (err.status !== 401) problem(err.message); else if (!(err instanceof Problem)) throw err; }
}
async function follow() { // the address says which one is open, so the phone's back button closes it
  if (!session) return;
  const [, kind, id] = /^#(booking|message)-(\d+)$/.exec(location.hash) || [];
  if (!kind) { const was = open; open = null; drawReader(); draw(); if (was) $('items').querySelector(`a[href="#${keyOf(was)}"]`)?.focus(); return; }
  try {
    const { item } = await ask('item', { kind, id: Number(id) });
    if (location.hash !== `#${kind}-${id}`) return;
    if (!item) { problem('That one is no longer there.'); location.hash = ''; return; }
    if (kind !== view) { // opened by its address while the other list was showing
      turnTo(kind); await load();
      if (location.hash !== `#${kind}-${id}`) return;
    }
    open = item; problem(''); drawReader(); draw(); $('reader').querySelector('h2').focus({ preventScroll: true });
    if (matchMedia('(max-width: 820px)').matches) scrollTo(0, 0);
  } catch (err) { if (err.status !== 401) problem(err.message); }
}
addEventListener('hashchange', () => { const m = /^#setup=([0-9a-f]{64})$/.exec(location.hash); if (m) beginSetup(m[1]); else follow(); });

// a look for new ones once a minute, and on coming back to the tab; it doesn't keep an unused session going
const look = () => { if (session && !$('desk').hidden && document.visibilityState === 'visible') load({ quiet: true }).catch(err => { if (err.status !== 401) problem(err.message); }); };
setInterval(look, 60000);
document.addEventListener('visibilitychange', look);

async function start() { await load(); front('desk'); await follow(); }

if (window.top !== window.self) document.body.replaceChildren(); // never inside another site's page
else {
  const setup = /^#setup=([0-9a-f]{64})$/.exec(location.hash);
  if (setup) beginSetup(setup[1]);
  else if (session) start().catch(err => { if (err.status !== 401) { show('desk'); problem(err.message); } });
  else { document.title = 'Sign in — TheNyala'; show('login'); }
}
