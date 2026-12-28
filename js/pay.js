// The payment page (pay.html#CODE). It asks nyala-submit what the code is for, shows the price and the QR pictures from
// js/pay-settings.js, and sends the receipt's reference number. The assistant then finds the payment in the business's own
// app and marks it paid on the admin page; this page shows that too, the next time it is opened.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  let PAY = window.NYALA_PAY, code = '', booking = null, send = (...given) => window.NyalaSite.payment(...given);

  // pay.html#PREVIEW: a sample of this page, to look at. It sends nothing, and its QR pictures can't take a payment.
  function preview() {
    const sample = name => ({ name: `${name} (sample)`, image: 'assets/pay/sample-qr.svg', account: 'Name on the account', number: '0900 000 0000' });
    PAY = { ...window.NYALA_PAY, prices: { 'Birth Chart Reading': 'Your price here' }, methods: [sample('GCash'), sample('Maya')] };
    code = 'ABCD2345'; booking = { reading: 'Birth Chart Reading', format: null, state: 'unpaid' };
    send = async () => ({ ...booking, state: 'sent' });
    $('pay-sample').hidden = false; draw();
  }
  const show = id => { for (const part of ['pay-wait', 'pay-do', 'pay-said']) $(part).hidden = part !== id; };
  const make = (tag, props, ...inside) => { const n = Object.assign(document.createElement(tag), props); n.append(...inside); return n; };

  function say(title, words, { again = false, focus = false } = {}) {
    $('pay-said-title').textContent = title; $('pay-said-text').textContent = words; $('pay-again').hidden = !again;
    show('pay-said');
    if (focus) { $('pay-said').focus({ preventScroll: true }); document.querySelector('.sheet').scrollIntoView({ block: 'start' }); }
  }
  function draw(focus = false) {
    const { reading, format, state } = booking;
    if (state === 'paid') return say('Payment received', `Thank you. Your ${reading} is paid for, and your reader will be in touch by email.`);
    if (state === 'sent') return say('Thank you', `We have your reference number for your ${reading}. We’ll find the payment on our side, then email you. There’s nothing else to do here.`, { again: true, focus });
    pay(focus);
  }
  function pay(focus = false) {
    const { reading, format } = booking, price = PAY.priceOf(reading, format);
    if (!price) return say('Not ready to pay yet', `Your booking for a ${reading} is in. Your reader will email you the price and how to pay.`);
    $('pay-reading').textContent = format ? `${reading}, ${format.replace(/\s*\(.*\)$/, '').toLowerCase()}` : reading;
    $('pay-price').textContent = price; $('pay-code').textContent = PAY.showCode(code);
    $('pay-methods').replaceChildren(...PAY.methods.map((m, i) => {
      const number = m.number ? make('span', { id: `pay-number-${i}` }, m.number) : null;
      return make('figure', {}, make('img', { src: m.image, alt: `QR code to pay with ${m.name}`, width: 220, height: 220 }),
        make('figcaption', {}, make('b', {}, m.name), ...(m.account ? [make('span', {}, m.account)] : []),
          ...(number ? [make('span', { className: 'pay-number' }, number, ' ', copyButton(number.id, `the ${m.name} number`))] : [])));
    }));
    show('pay-do');
    if (focus) $('pay-form').elements.reference.focus();
  }
  const copyButton = (id, what) => { const b = make('button', { type: 'button', className: 'pay-copy' }, 'Copy', make('span', { className: 'sr-only' }, ` ${what}`)); b.dataset.copy = id; return b; };
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    const was = [...b.childNodes];
    try { await navigator.clipboard.writeText($(b.dataset.copy).textContent); b.textContent = 'Copied'; } catch { b.textContent = 'Couldn’t copy'; }
    setTimeout(() => b.replaceChildren(...was), 2000);
  });
  $('pay-again').addEventListener('click', () => pay(true));

  async function open() {
    code = decodeURIComponent(location.hash.slice(1)).toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code === 'PREVIEW') return preview();
    if (!code) return say('Open your payment link', 'This page shows the payment for one booking. Open the link you were given when you booked, or write to us and we’ll send it again.');
    show('pay-wait');
    try { booking = await send(code); draw(); } catch (err) {
      say(err.status === 404 ? 'We couldn’t find that booking' : 'Your booking couldn’t open', err.message || 'Check your internet connection, then reload this page.');
    }
  }
  addEventListener('hashchange', open);

  $('pay-form').addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.currentTarget, input = form.elements.reference, button = form.querySelector('[type=submit]'), error = $('pay-error');
    if (button.getAttribute('aria-busy') === 'true') return;
    const wrong = message => { error.textContent = message; input.setAttribute('aria-invalid', 'true'); input.focus(); };
    error.textContent = ''; input.removeAttribute('aria-invalid');
    if (!input.value.trim()) return wrong('Type the reference number from your receipt, so we can find your payment.');
    button.setAttribute('aria-busy', 'true'); button.textContent = 'Sending…';
    try { booking = await send(code, input.value); form.reset(); draw(true); } catch (err) {
      wrong(err.message || 'That couldn’t be sent just now. Check your connection and press the button again.');
    } finally { button.removeAttribute('aria-busy'); button.textContent = 'I’ve paid'; }
  });
  open();
})();
