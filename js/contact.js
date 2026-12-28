// The contact form (contact.html): name, email and message, checked the same way as the intake (each message names
// what's missing and how to put it right; errors show after the first try to send, then update as the visitor types).
// The heading and confirmation use the shared Living Collage motion.
// Delivered through js/site.js (2026-12-11): the form service is set there, and the thank-you shows only once the
// message is delivered (until a service is set, the thank-you shows but nothing is sent).
(() => {
  const form = document.getElementById('contact');
  if (!form) return;
  const summary = document.getElementById('form-summary');

  const MESSAGES = {
    name: 'Please enter your name so your reader knows who is writing.',
    email: ['Please enter your email address so your reader can reply.', 'That email address looks incomplete. Check it has an @ and a domain, like name@example.com.'],
    message: 'Please write your message, even a line or two.',
  };
  let tried = false;
  const problem = el => {
    const v = el.value.trim();
    if (el.name === 'email') return !v ? MESSAGES.email[0] : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? MESSAGES.email[1] : '';
    return v ? '' : MESSAGES[el.name];
  };
  let n = 0;
  const errorFor = el => {
    const host = el.closest('.field');
    let e = host.querySelector(':scope > .field-error');
    if (!e) host.append(e = Object.assign(document.createElement('p'), { className: 'field-error', id: `contact-error-${++n}` }));
    return e;
  };
  const validate = moveFocus => {
    let first = null, count = 0;
    form.querySelectorAll('[required]').forEach(el => {
      const msg = problem(el), err = errorFor(el);
      err.textContent = msg;
      el.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (msg) { el.setAttribute('aria-describedby', err.id); count++; first ??= el; } else el.removeAttribute('aria-describedby');
    });
    summary.textContent = count ? `${count === 1 ? 'One detail is missing or needs' : `${count} details are missing or need`} a look. They’re marked above.` : '';
    if (moveFocus && first) first.focus();
    return !count;
  };
  form.addEventListener('input', () => { if (tried) validate(false); });

  form.addEventListener('submit', e => {
    e.preventDefault();
    tried = true;
    if (!validate(true)) return;
    const data = Object.fromEntries(new FormData(form));
    // sent to the reader through js/site.js (the form service set there); the thank-you shows only once it's delivered
    const send = form.querySelector('.step-send');
    if (send.getAttribute('aria-busy') === 'true') return;
    send.setAttribute('aria-busy', 'true'); send.disabled = true;
    const label = send.textContent; send.textContent = 'Sending…';
    summary.textContent = '';
    (window.NyalaSite ? window.NyalaSite.send('contact', data) : Promise.resolve({ sent: false })).then(result => {
      if (result.sent) window.NyalaSite.track('message_sent');
      thank(data);
    }).catch(err => {
      send.removeAttribute('aria-busy'); send.disabled = false; send.textContent = label;
      summary.textContent = err.message || 'Your message couldn’t be sent just now. Check your connection and press Send message again; what you wrote is still here.';
    });
  });
  function thank(data) {
    document.getElementById('thanks-name').textContent = data.name.trim();
    document.getElementById('thanks-email').textContent = data.email.trim();
    form.hidden = true;
    const thanks = document.getElementById('thanks');
    thanks.hidden = false; thanks.focus({ preventScroll: true });
    window.NyalaMotion?.reveal?.(thanks);
    document.querySelector('.sheet').scrollIntoView({ block: 'start' });
  }
})();
