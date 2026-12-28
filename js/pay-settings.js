// Paying by QR (2026-12-28): the prices and QR pictures shown at the last step of the booking form, on the payment page
// (pay.html) and on the admin page. While there is no QR picture here, or a reading has no price, that step says payment
// opens soon and the form can be sent without paying; once both are here, the form asks for the receipt's number first.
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
