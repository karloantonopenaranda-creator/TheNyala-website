// What the booking form's payment step (js/booking.js), the payment page (js/pay.js) and the admin page share about
// paying by QR. The prices and pictures themselves are in js/pay-settings.js, which loads first.
(() => {
  'use strict';
  const PAY = window.NYALA_PAY;
  const make = (tag, props, ...inside) => { const n = Object.assign(document.createElement(tag), props); n.append(...inside); return n; };

  // the price of a booking, or '' when it can't be paid for on the site yet
  PAY.priceOf = function (reading, format) {
    const price = this.prices[reading], kind = typeof price === 'object' && Object.keys(price).find(k => String(format || '').startsWith(k));
    return this.methods.length ? (typeof price === 'string' ? price : kind ? price[kind] : '') : '';
  };
  PAY.showCode = code => `${code.slice(0, 4)}-${code.slice(4)}`; // a booking's code, as it is written in its payment link

  // the QR pictures with whose account each one is; or, while there are none, frames that say so
  PAY.draw = function (host, open) {
    if (!open) {
      host.replaceChildren(...['E-wallet', 'Bank app'].map(name => make('figure', {}, make('div', { className: 'pay-soon' }, 'QR code coming soon'), make('figcaption', {}, make('b', {}, name)))));
      return;
    }
    host.replaceChildren(...this.methods.map((m, i) => {
      const copy = () => { const b = make('button', { type: 'button', className: 'pay-copy' }, 'Copy', make('span', { className: 'sr-only' }, ` the ${m.name} number`)); b.dataset.copy = `pay-number-${i}`; return b; };
      return make('figure', {}, make('img', { src: m.image, alt: `QR code to pay with ${m.name}`, width: 220, height: 220 }),
        make('figcaption', {}, make('b', {}, m.name), ...(m.account ? [make('span', {}, m.account)] : []),
          ...(m.number ? [make('span', { className: 'pay-number' }, make('span', { id: `pay-number-${i}` }, m.number), ' ', copy())] : [])));
    }));
  };
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    const was = [...b.childNodes];
    try { await navigator.clipboard.writeText(document.getElementById(b.dataset.copy).textContent); b.textContent = 'Copied'; } catch { b.textContent = 'Couldn’t copy'; }
    setTimeout(() => b.replaceChildren(...was), 2000);
  });

  // what is wrong with a receipt's reference number, or ''
  PAY.wrongReference = value => !value.trim() ? 'Type the reference number from your receipt, so we can find your payment.'
    : /^[A-Za-z0-9]{4,40}$/.test(value.replace(/[\s-]/g, '')) ? '' : 'That doesn’t look like a reference number. It has only letters and numbers, at least four.';
})();
