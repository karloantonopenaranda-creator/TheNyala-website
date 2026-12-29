// A practice copy of TheNyala with its admin page, on this computer only: made-up clients, a throwaway database, and
// nothing sent to Supabase, Slack or anyone's email. The site's own forms work here too and arrive on the admin page.
// Usage (from the project folder):  npm i --no-save @electric-sql/pglite   (once)
//                                   node tools/admin-demo.mjs              then open http://localhost:8091/practice
// Everything starts fresh each time it is run.
import http from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startLocal } from './nyala-local-db.mjs';
import { codeAt, hashPassword, stepNow } from '../supabase/functions/nyala-admin/login.ts';
import qrcode from '../js/vendor/qrcode.js';

const PORT = Number(process.argv[2]) || 8091, SITE = `http://localhost:${PORT}`, ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const PRACTICE = { email: 'practice@example.com', password: 'practice password only', secret: 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP' };
const local = await startLocal({ origins: SITE });

// ----- made-up clients
const hoursAgo = h => new Date(Date.now() - h * 36e5).toISOString();
const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const booking = (name, reading, status, hours, answers) => local.db.query(
  'insert into public.nyala_intakes (name, email, reading, status, created_at, answers) values ($1, $2, $3, $4, $5, $6)',
  [name, `${name.split(' ')[0].toLowerCase()}@example.com`, reading, status, hoursAgo(hours), answers]);
const message = (name, status, hours, words) => local.db.query(
  'insert into public.nyala_messages (name, email, status, created_at, message) values ($1, $2, $3, $4, $5)',
  [name, `${name.split(' ')[0].toLowerCase()}@example.com`, status, hoursAgo(hours), words]);
await booking('Marisol Vega', 'Birth Chart + Tarot Reading', 'new', 0.6, { pronouns: 'she/her', dob: '1991-08-23', birth_time: '04:15', birth_time_confidence: '9', birthplace: 'Oaxaca, Mexico',
  reason: 'I’m moving countries in the spring and want to understand the pattern I keep repeating when I start over.', situation: 'I resigned last week. I feel sure in the mornings and terrified at night.',
  questions: 'What am I carrying from the last chapter that I can put down?\nWhat should I look after first when I arrive?', chart_areas: '1. Career and purpose; 2. Family and home', tarot_areas: '1. Life transitions; 2. Love and relationships', preferred_date: day(9) });
await booking('Theo Lindqvist', 'Digital Tarot Reading', 'new', 5, { tarot_format: 'Three questions', situation: 'Two job offers, both decent.', question_1: 'What would I be saying no to if I take the first one?',
  question_2: 'What does the second one ask of me that I haven’t noticed?', question_3: 'What am I not letting myself want?', preferred_date: day(5) });
await message('Priya Raman', 'new', 20, 'Hello! I’d like to give a birth chart reading to my sister for her birthday. Can I book it for her, or does she need to fill in the form herself?');
await booking('Jonah Beck', 'Birth Chart Reading', 'new', 27, { dob: '1984-01-02', birth_time: '17:40', birth_time_confidence: '4', birthplace: 'Leeds, England', reason: 'Turning a corner after a long illness.', chart_areas: '1. Health and wellbeing; 2. Personality and strengths; 3. Career and purpose', anything_else: 'My birth time is from my mother’s memory. She says “around teatime”.' });
await booking('Amara Osei', 'Digital Tarot Reading', 'replied', 52, { tarot_format: 'One question', situation: 'Thinking of going back to study.', question: 'What will help me finish this time?', preferred_date: day(3) });
await message('Lucía Ferrer', 'replied', 75, 'Do you do readings in Spanish?');
await booking('Kenji Mori', 'Digital Tarot Reading', 'replied', 98, { tarot_format: 'Live 30-minute session', pronouns: 'he/him', questions: 'My brother and I haven’t spoken in a year. Where do I begin?', session_areas: '1. Family; 2. Healing', preferred_date: day(2) });
await booking('Freya Nolan', 'Birth Chart Reading', 'done', 260, { dob: '1996-11-30', birth_time: '23:05', birth_time_confidence: '10', birthplace: 'Cork, Ireland', reason: 'Curiosity, mostly.', chart_areas: '1. Love and relationships' });
await message('Dana Whitlock', 'done', 330, 'Thank you for the reading. I’ve listened to the recording three times.');
await booking('Sam Okafor', 'Digital Tarot Reading', 'held', 140, { tarot_format: 'One question', situation: 'Newly single.', question: 'How do I stop waiting for a message?', preferred_date: day(6) });
await message('Best Rankings Team', 'held', 141, 'We can put your website on the first page of search results. Reply for prices.');
await message('Crypto Growth Partner', 'spam', 400, 'Double your money in one week.');
await local.db.query(`update public.nyala_intakes set pay_state = 'sent', pay_reference = '5012883417206', pay_sent_at = now() - interval '4 hours' where name = 'Theo Lindqvist'`);
await local.db.query(`update public.nyala_intakes set pay_state = 'paid', pay_reference = '5012771904455', pay_sent_at = now() - interval '90 hours', paid_at = now() - interval '88 hours', paid_by = 'Practice' where name = 'Kenji Mori'`);
await local.db.query(`insert into public.nyala_admins (email, name, password_hash, totp_secret) values ($1, 'Practice', $2, $3)`, [PRACTICE.email, await hashPassword(PRACTICE.password), PRACTICE.secret]);

// ----- made-up prices and QR pictures: these can't take a payment
const SAMPLE = `window.NYALA_PAY.prices = { 'Digital Tarot Reading': { 'One question': '₱111 (sample)', 'Three questions': '₱222 (sample)', 'Live 30-minute session': '₱333 (sample)' }, 'Birth Chart Reading': '₱444 (sample)', 'Birth Chart + Tarot Reading': '₱555 (sample)' };
window.NYALA_PAY.methods = [{ name: 'GCash (sample)', image: '/practice/sample-qr.svg?GCash', account: 'Sample Name', number: '0900 000 0000' }, { name: 'Maya (sample)', image: '/practice/sample-qr.svg?Maya', account: 'Sample Name', number: '0900 000 0001' }];`;
const sampleQr = () => { const q = qrcode(0, 'M'); q.addData('SAMPLE ONLY. This is not a payment code.'); q.make(); return q.createSvgTag({ cellSize: 6, margin: 12 }); };

// ----- the practice start page
const START = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Practice admin page</title>
<style>body{max-width:620px;margin:40px auto;padding:0 20px;font:18px/1.55 system-ui;color:#2a0c07;background:#f6f0e6}h1{font-size:30px;line-height:1.2}h2{font-size:21px;margin:34px 0 6px}a{color:#6e1f12}
code{font:600 18px ui-monospace,Consolas,monospace;background:#fffdf7;padding:2px 8px;border-radius:3px}dl{display:grid;grid-template-columns:auto 1fr;gap:8px 18px;align-items:baseline}dd{margin:0}</style>
<h1>Practice copy of the admin page</h1><p>The clients here are made up. Nothing you do on this copy reaches the live website.</p>
<h2>Look around first</h2><p><a href="/admin" target="_blank">Open the sign-in page</a> and use these:</p>
<dl><dt>Email</dt><dd><code>${PRACTICE.email}</code></dd><dt>Password</dt><dd><code>${PRACTICE.password}</code></dd><dt>Code</dt><dd><code id="c">······</code> <span id="s"></span></dd></dl>
<h2>Try the assistant’s first visit</h2><p><a href="/practice/setup" target="_blank">Open a setup link</a> to choose a password and add it to your phone. Each press makes a new link and cancels the one before.</p>
<h2>Send yourself a booking</h2><p><a href="/book" target="_blank">Fill in the booking form</a> or <a href="/contact" target="_blank">write a message</a>. A booking appears under Bookings and a message under Messages, within a minute.</p>
<h2>Try a payment</h2><p>At the last step of the booking form, type any number as the reference, then send. The booking shows under Payments on the admin page. The prices and QR pictures here are samples.</p>
<script>const t=async()=>{const r=await(await fetch('/practice/code')).json();c.textContent=r.code;s.textContent='changes in '+r.left+' s'};t();setInterval(t,1000)</script>`;

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.webp': 'image/webp', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.mp4': 'video/mp4', '.webm': 'video/webm' };
const server = http.createServer(async (req, res) => {
  const send = (status, type, body, more = {}) => { res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', ...more }); res.end(body); };
  try {
    const { pathname } = new URL(req.url, SITE);
    const fn = pathname.startsWith('/practice/') && local.functions[pathname.slice(10)];
    if (fn) {
      const chunks = []; for await (const c of req) chunks.push(c);
      const headers = { origin: req.headers.origin || SITE, 'cf-connecting-ip': '127.0.0.1', 'x-nyala-session': req.headers['x-nyala-session'] || '' };
      const r = await fn(new Request(SITE + pathname, { method: req.method, headers, ...(chunks.length ? { body: Buffer.concat(chunks) } : {}) }));
      return send(r.status, 'application/json', Buffer.from(await r.arrayBuffer()));
    }
    if (pathname === '/practice') return send(200, TYPES['.html'], START);
    if (pathname === '/practice/code') return send(200, TYPES['.json'], JSON.stringify({ code: await codeAt(PRACTICE.secret, stepNow()), left: 30 - Math.floor(Date.now() / 1000) % 30 }));
    if (pathname === '/practice/sample-qr.svg') return send(200, TYPES['.svg'], sampleQr());
    if (pathname === '/practice/setup') return send(302, 'text/plain', '', { Location: await local.invite('assistant@example.com', 'Assistant', '/admin') });

    let file = path.join(ROOT, decodeURIComponent(pathname.endsWith('/') ? pathname + 'index.html' : pathname));
    if (!existsSync(file) && existsSync(file + '.html')) file += '.html'; // /book opens book.html, as on GitHub Pages
    if (!file.startsWith(ROOT + path.sep) || !existsSync(file) || !statSync(file).isFile()) return send(404, 'text/plain', 'Not found');
    // this copy's forms go to this copy's database, never to the live one
    if (pathname === '/js/site.js') return send(200, TYPES['.js'], readFileSync(file, 'utf8').replace(/formEndpoint: '[^']*'/, "formEndpoint: '/practice/nyala-submit'").replace(/recaptchaKey: '[^']*'/, "recaptchaKey: ''"));
    if (pathname === '/js/pay-settings.js') return send(200, TYPES['.js'], readFileSync(file, 'utf8') + SAMPLE);
    const { size } = statSync(file), range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || ''), from = range ? Number(range[1]) : 0, to = range && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (from > to) return send(416, 'text/plain', '');
    res.writeHead(range ? 206 : 200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Content-Length': to - from + 1, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache',
      ...(range ? { 'Content-Range': `bytes ${from}-${to}/${size}` } : {}) });
    createReadStream(file, { start: from, end: to }).on('error', () => res.destroy()).pipe(res);
  } catch (e) { console.error(e); if (!res.headersSent) send(500, 'text/plain', 'Something went wrong in the practice copy.'); }
});
server.listen(PORT, 'localhost', () => console.log(`Practice copy: ${SITE}/practice`));
