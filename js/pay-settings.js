// Paying by QR (2026-12-28): everything the payment page (pay.html), the booking's thank-you and the admin page need to know
// about payment. While there is no QR picture here, or a reading has no price, no payment step is shown for it.
// This file is public, like the rest of the site: put only what a client needs in order to pay.
// - prices: exactly as clients should read them, with the currency, like '₱1,500'. Changing one changes it at once on the
//   payment page of every booking, including those already sent.
// - methods: one for each QR picture, in the order to show them. Put the picture in assets/pay/ and add a line like this:
//     { name: 'GCash', image: 'assets/pay/gcash.png', account: 'Name on the account', number: '0917 000 0000' },
//   account is what the client's app should show them before they pay; number is optional, for paying without the QR.
window.NYALA_PAY = {
  prices: {
    'Digital Tarot Reading': { 'One question': '', 'Three questions': '', 'Live 30-minute session': '' },
    'Birth Chart Reading': '',
    'Birth Chart + Tarot Reading': '',
  },
  methods: [
  ],
};
// the price of a booking, or '' when it can't be paid for here yet
window.NYALA_PAY.priceOf = function (reading, format) {
  const price = this.prices[reading], kind = typeof price === 'object' && Object.keys(price).find(k => String(format || '').startsWith(k));
  return this.methods.length ? (typeof price === 'string' ? price : kind ? price[kind] : '') : '';
};
window.NYALA_PAY.showCode = code => `${code.slice(0, 4)}-${code.slice(4)}`;
