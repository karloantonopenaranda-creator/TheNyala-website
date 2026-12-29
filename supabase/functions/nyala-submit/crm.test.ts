// node --test supabase/functions/nyala-submit/crm.test.ts : forms sent through the whole function, on the real migrations in a
// throwaway database, to a stand-in GoHighLevel (needs once: npm i --no-save @electric-sql/pglite)
import test, { after, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { startLocal } from '../../../tools/nyala-local-db.mjs'
import { LOCATION, standInGhl, TOKEN } from '../../../tools/ghl-stand-in.mjs'
import { ANSWERS, forgetBoards, noteOf, pause } from './crm.ts'

const SITE = 'http://localhost:8080'
let ghl = standInGhl(), mails: any[] = [], google: any = null
globalThis.fetch = (async (url: string, init: any) => {
  if (String(url).startsWith('https://services.leadconnectorhq.com/')) return ghl.fetch(String(url), init)
  if (String(url).includes('resend.com')) { mails.push(JSON.parse(init.body)); return new Response('{}') }
  if (String(url).includes('siteverify') && google) return new Response(JSON.stringify(google))
  throw new Error(`the test tried to reach ${url}`)
}) as typeof fetch
const local = await startLocal({ origins: SITE })
Object.assign(local.env, { NYALA_GHL_TOKEN: TOKEN, NYALA_GHL_LOCATION: LOCATION, RESEND_API_KEY: 'k', NYALA_NOTIFY_TO: 'reader@example.com' })
pause.ms = [1, 1]
const logged: string[] = []
console.error = (...a: unknown[]) => { logged.push(a.join(' ')) }

let ip = 0
const call = (method: string, body?: unknown) => local.functions['nyala-submit'](new Request('http://f/', { method, headers: { origin: SITE, 'cf-connecting-ip': `10.4.${ip >> 8}.${ip++ & 255}` }, ...(body ? { body: JSON.stringify(body) } : {}) }))
const later = async <T>(ms: number, f: () => Promise<T>) => { const now = Date.now; Date.now = () => now() + ms; try { return await f() } finally { Date.now = now } }
async function send(form: string, fields: Record<string, unknown>) {
  const { pass } = await later(-10_000, async () => (await call('GET')).json())
  const r = await call('POST', { form, fields, pass, captcha: 'token' })
  assert.equal(r.status, 200)
  const said = await r.json(); await local.settle(); return said
}
const one = async (sql: string) => (await local.db.query(sql)).rows[0] as any
const BOOKING = { name: 'Marisol Vega', email: 'Marisol@Example.com', reading: 'Digital Tarot Reading', tarot_format: 'One question', question: 'Where do I begin?\nAnd <b>when</b> & how?', preferred_date: '2027-01-09' }
const MESSAGE = { name: 'Priya Raman', email: 'priya@example.com', message: 'Can I book for my sister?' }
let ahead = 0
/** Someone opens the site an hour later, which is when unfinished copies are tried again. (The practice database reads the same clock.) */
const visitLater = async () => {
  await local.db.exec(`update public.nyala_intakes set crm = crm || '{"at":"2026-01-01T00:00:00Z"}' where crm is not null; update public.nyala_messages set crm = crm || '{"at":"2026-01-01T00:00:00Z"}' where crm is not null`)
  await later(ahead += 3600_000, () => call('GET')); await local.settle()
}
after(() => local.db.close())
beforeEach(async () => {
  ghl = standInGhl(); mails = []; logged.length = 0; google = null; delete local.env.NYALA_RECAPTCHA_SECRET; local.env.NYALA_GHL_TOKEN = TOKEN; forgetBoards()
  await local.db.exec('delete from public.nyala_form_passes; delete from public.nyala_intakes; delete from public.nyala_messages; update public.nyala_guard set flood_until = null')
})

test('a booking arrives as a contact, a card under New, and a note with every answer', async () => {
  const { code } = await send('intake', BOOKING)
  assert.deepEqual(ghl.contacts.map((c: any) => [c.name, c.email]), [['Marisol Vega', 'marisol@example.com']])
  const [card] = ghl.cards
  assert.equal(card.name, 'Marisol Vega: Digital Tarot Reading (One question)'); assert.equal(card.pipelineId, 'board-bookings'); assert.equal(ghl.stageOf(card), 'New')
  const [note] = ghl.notes
  assert.deepEqual(note.relations, [{ objectKey: 'contact', recordId: 'contact-1' }, { objectKey: 'opportunity', recordId: card.id }])
  assert.match(note.body, /Where do I begin\?<br>And &lt;b&gt;when&lt;\/b&gt; &amp; how\?/, 'what is typed can only be text')
  assert.match(note.body, /Saturday,? 9 January 2027/); assert.ok(note.body.includes(`https://thenyala.com/pay.html#${code}`)); assert.match(note.body, /Found us through<\/strong><br>Direct/)
  assert.ok((await one('select crm from public.nyala_intakes')).crm.done); assert.equal(ghl.notes.length, 1)
  assert.equal(mails.length, 1); assert.doesNotMatch(mails[0].text, /GoHighLevel|Marisol/); assert.equal(logged.length, 0)
})
test('a message goes to its own board; a paid booking to Payments; a doubtful form to Held', async () => {
  await send('contact', MESSAGE)
  assert.equal(ghl.cards[0].pipelineId, 'board-messages'); assert.equal(ghl.cards[0].name, 'Priya Raman'); assert.match(ghl.notes[0].body, /Can I book for my sister\?/)
  await send('intake', { ...BOOKING, pay_reference: '5012 8834 17206' })
  assert.equal(ghl.stageOf(ghl.cards[1]), 'Payments'); assert.match(ghl.notes[1].body, /5012883417206/)
  local.env.NYALA_RECAPTCHA_SECRET = 's'; google = { success: true, score: 0.1, action: 'contact', hostname: 'thenyala.com' }
  await send('contact', { ...MESSAGE, email: 'doubt@example.com' })
  assert.equal(ghl.stageOf(ghl.cards[2]), 'Held'); assert.match(ghl.notes[2].body, /Check this one first/); assert.match(mails[2].subject, /to check/)
})
test('a client who comes back keeps their name, whoever typed the form, and gets a second card', async () => {
  await send('intake', BOOKING); await send('intake', { ...BOOKING, name: 'Someone Else', reading: 'Birth Chart Reading', tarot_format: '' })
  assert.equal(ghl.contacts.length, 1); assert.equal(ghl.contacts[0].name, 'Marisol Vega')
  assert.deepEqual(ghl.cards.map((c: any) => c.name), ['Marisol Vega: Digital Tarot Reading (One question)', 'Someone Else: Birth Chart Reading'])
  assert.match(ghl.notes[1].body, /From<\/strong><br>Someone Else<br>Marisol@Example.com/)
})
test('with one card a client, a new booking brings that card back to New, and a doubtful form leaves it alone', async () => {
  ghl.several = false
  await send('intake', BOOKING); Object.assign(ghl.cards[0], { status: 'won', pipelineStageId: ghl.pipelines[0].stages[3].id })
  await send('intake', { ...BOOKING, tarot_format: 'Three questions' })
  assert.equal(ghl.cards.length, 1); assert.deepEqual([ghl.stageOf(ghl.cards[0]), ghl.cards[0].status], ['New', 'open']); assert.match(ghl.cards[0].name, /Three questions/); assert.equal(ghl.notes.length, 2)
  local.env.NYALA_RECAPTCHA_SECRET = 's'; google = { success: false }
  await send('intake', { ...BOOKING, name: 'Bot' })
  assert.equal(ghl.stageOf(ghl.cards[0]), 'New'); assert.doesNotMatch(ghl.cards[0].name, /Bot/); assert.equal(ghl.notes.length, 3)
})
test('while GoHighLevel is down the form is safe, the email says so, and the copy is finished later, once', async () => {
  ghl.fail = () => 'down'
  assert.ok((await send('intake', BOOKING)).ok)
  assert.equal(ghl.calls.length, 3, 'three tries'); assert.match(mails[0].text, /couldn’t be copied to GoHighLevel yet/)
  assert.ok(!(await one('select crm from public.nyala_intakes')).crm.done)
  ghl.fail = (m: string, p: string) => p === '/notes/' ? 503 : null // back, but the last step fails
  await visitLater(); assert.equal(ghl.cards.length, 1); assert.equal(ghl.notes.length, 0)
  ghl.fail = null
  await visitLater(); assert.deepEqual([ghl.contacts.length, ghl.cards.length, ghl.notes.length], [1, 1, 1]); assert.equal(ghl.contacts[0].name, 'Marisol Vega')
  await visitLater(); assert.deepEqual([ghl.contacts.length, ghl.cards.length, ghl.notes.length], [1, 1, 1])
  assert.ok(logged.every((l) => !/marisol|vega|begin/i.test(l)), 'the log never names anyone')
})
test('a copy that is under way, spam, and forms from before are not tried again', async () => {
  ghl.fail = () => 500
  await send('contact', MESSAGE)
  await local.db.exec(`insert into public.nyala_messages (name, email, message) values ('Before', 'before@example.com', 'x')`)
  ghl.fail = null; ghl.calls = []
  const waiting = async () => (await one('select public.nyala_crm_waiting() as v')).v.map((i: any) => i.name)
  assert.deepEqual(await waiting(), [], 'tried less than five minutes ago')
  await local.db.exec(`update public.nyala_messages set status = 'spam' where name <> 'Before'`)
  await visitLater(); assert.equal(ghl.calls.length, 0)
  await local.db.exec(`update public.nyala_messages set status = 'new', created_at = now() - interval '15 days'`)
  await visitLater(); assert.equal(ghl.calls.length, 0, 'given up after two weeks')
  await local.db.exec(`update public.nyala_messages set created_at = now() - interval '13 days'`)
  await visitLater(); assert.deepEqual(ghl.cards.map((c: any) => c.name), ['Priya Raman'], 'the one from before stays where it is')
})
test('two visitors at the same moment never take the same unfinished copy', async () => {
  await local.db.exec(`insert into public.nyala_messages (name, email, message, crm) select 'M' || n, 'm@example.com', 'x', '{"at":"2026-01-01T00:00:00Z"}' from generate_series(1, 8) n`)
  const take = async () => (await one('select public.nyala_crm_waiting() as v')).v.map((i: any) => i.id)
  const [a, b, c] = [await take(), await take(), await take()]
  assert.equal(a.length, 5); assert.equal(b.length, 3); assert.equal(c.length, 0); assert.equal(new Set([...a, ...b]).size, 8)
})
test('a token of another business gets nothing about the client; a wrong token or a missing board is only logged', async () => {
  ghl.pipelines.forEach((p: any) => { p.locationId = 'loc-another-business' })
  await send('contact', MESSAGE)
  assert.deepEqual(ghl.calls.map((c: any) => c.path), ['/opportunities/pipelines']); assert.match(logged.join(), /WRONG_ACCOUNT/)
  local.env.NYALA_GHL_TOKEN = 'pit-expired'; forgetBoards(); ghl.calls = []; logged.length = 0
  await send('contact', MESSAGE); assert.equal(ghl.calls.length, 1, 'no use trying again at once'); assert.match(logged.join(), /401 UNAUTHORIZED/)
  local.env.NYALA_GHL_TOKEN = TOKEN; ghl = standInGhl(); ghl.pipelines = []; logged.length = 0
  await send('contact', MESSAGE); assert.match(logged.join(), /BOARD_NOT_FOUND/); assert.equal(ghl.contacts.length, 0)
})
test('without both secrets nothing is copied, and the notice reads as before', async () => {
  delete local.env.NYALA_GHL_TOKEN
  await send('contact', MESSAGE)
  assert.equal(ghl.calls.length, 0); assert.equal(mails.length, 1); assert.doesNotMatch(mails[0].text, /GoHighLevel/); assert.equal((await one('select crm from public.nyala_messages')).crm, null)
})
test('“I’ve paid” on the payment page moves the card to Payments and adds the reference', async () => {
  const { code } = await send('intake', BOOKING)
  assert.equal((await call('POST', { form: 'payment', code, reference: 'GC 7788 9900' })).status, 200); await local.settle()
  assert.equal(ghl.stageOf(ghl.cards[0]), 'Payments'); assert.equal(ghl.notes.length, 2); assert.match(ghl.notes[1].body, /GC77889900/)
})
const CHART = { ...BOOKING, reading: 'Birth Chart + Tarot Reading', tarot_format: '', dob: '1994-08-03', birth_time: '00:05', birthplace: 'Cebu City, Philippines', pay_reference: 'GC 1234 5678' }
/** A card's boxes as the assistant sees them, whichever way this computer writes "Saturday, 9 January". */
const boxes = (card: any) => Object.fromEntries(Object.entries(ghl.boxesOf(card)).map(([k, v]) => [k, String(v).replace('Saturday,', 'Saturday')])) as any
const madeBoxes = () => ghl.calls.filter((c: any) => c.path === '/custom-fields/' && c.method === 'POST').length
test('a booking fills the boxes on its card, which are made the first time and never twice', async () => {
  await send('intake', BOOKING)
  assert.deepEqual(boxes(ghl.cards[0]), { Reading: 'Digital Tarot Reading', 'Tarot format': 'One question', 'Preferred date': 'Saturday 9 January 2027' })
  assert.deepEqual(ghl.fields.map((f: any) => f.name), ['Reading', 'Tarot format', 'Preferred date', 'Date of birth', 'Birth time', 'Birthplace', 'Payment reference'])
  assert.deepEqual(ghl.folders.map((f: any) => f.name), ['TheNyala booking']); assert.equal(madeBoxes(), 8)
  ghl.fields[4].name = 'Time of birth' // the assistant may rename one
  forgetBoards(); await send('intake', CHART)
  assert.deepEqual(boxes(ghl.cards[1]), { Reading: 'Birth Chart + Tarot Reading', 'Preferred date': 'Saturday 9 January 2027', 'Date of birth': '3 August 1994', 'Time of birth': '12:05 am (00:05)', Birthplace: 'Cebu City, Philippines', 'Payment reference': 'GC12345678' })
  assert.equal(madeBoxes(), 8); assert.equal(boxes(ghl.cards[0]).Reading, 'Digital Tarot Reading', 'the first booking keeps its own')
  assert.match(ghl.notes[1].body, /Cebu City, Philippines/, 'the note still has everything'); assert.equal(logged.length, 0)
})
test('a message has no boxes and makes none, on a new card or one used again', async () => {
  ghl.several = false
  await send('contact', MESSAGE); await send('contact', { ...MESSAGE, message: 'And for my brother?' })
  assert.equal(ghl.cards.length, 1); assert.equal(ghl.notes.length, 2)
  assert.ok(!ghl.calls.some((c: any) => c.path === '/custom-fields/' || c.body?.customFields))
})
test('when a client’s one card is used again, no box keeps an answer from the booking before', async () => {
  ghl.several = false
  await send('intake', CHART); await send('intake', BOOKING)
  const none = 'Not in this booking'
  assert.equal(ghl.cards.length, 1)
  assert.deepEqual(boxes(ghl.cards[0]), { Reading: 'Digital Tarot Reading', 'Tarot format': 'One question', 'Preferred date': 'Saturday 9 January 2027', 'Date of birth': none, 'Birth time': none, Birthplace: none, 'Payment reference': none })
})
test('“I’ve paid” fills the payment box and leaves the others', async () => {
  const { code } = await send('intake', BOOKING)
  await call('POST', { form: 'payment', code, reference: 'GC 7788 9900' }); await local.settle()
  assert.deepEqual(boxes(ghl.cards[0]), { Reading: 'Digital Tarot Reading', 'Tarot format': 'One question', 'Preferred date': 'Saturday 9 January 2027', 'Payment reference': 'GC77889900' })
})
test('boxes that can’t be made cost nothing but the boxes', async () => {
  ghl.fail = (_m: string, p: string) => p === '/custom-fields/' ? 403 : null
  await send('intake', BOOKING)
  assert.deepEqual([ghl.cards.length, ghl.notes.length], [1, 1]); assert.ok((await one('select crm from public.nyala_intakes')).crm.done)
  assert.doesNotMatch(mails[0].text, /GoHighLevel/); assert.match(logged.join(), /boxes.*403/)
  ghl.fail = (_m: string, p: string) => p === '/custom-fields/' ? 'down' : null; ghl.calls = []
  await send('intake', BOOKING); assert.equal(ghl.cards.length, 2); assert.equal(ghl.calls.filter((c: any) => c.path === '/custom-fields/').length, 1, 'the booking doesn’t wait for more tries')
  ghl.fail = null; await send('intake', BOOKING); assert.equal(boxes(ghl.cards[2]).Reading, 'Digital Tarot Reading', 'made as soon as they can be')
})
test('a card refused because of its boxes is sent again without them, new or used again', async () => {
  ghl.several = false
  ghl.fail = (_m: string, _p: string, body: any) => body?.customFields ? 422 : null
  await send('intake', BOOKING); assert.equal(ghl.cards.length, 1); assert.equal(ghl.stageOf(ghl.cards[0]), 'New'); assert.equal(ghl.notes.length, 1)
  await send('intake', { ...BOOKING, pay_reference: '12345678' }); assert.equal(ghl.cards.length, 1); assert.equal(ghl.stageOf(ghl.cards[0]), 'Payments'); assert.equal(ghl.notes.length, 2)
  assert.ok(logged.every((l) => !/marisol|vega|begin/i.test(l)), 'the log never names anyone')
})
test('a box that someone else made in the same moment is used, and the rest are still made', async () => {
  let taken = true
  ghl.fail = (m: string, p: string, body: any) => taken && m === 'POST' && p === '/custom-fields/' && body.fieldKey?.endsWith('tarot_format') ? (taken = false, 409) : null
  await send('intake', BOOKING)
  assert.equal(ghl.fields.length, 6); assert.equal(boxes(ghl.cards[0])['Preferred date'], 'Saturday 9 January 2027'); assert.equal(logged.length, 0)
})
test('the longest form fits in one note, and every field of the booking page has its label', () => {
  const names = [...readFileSync(new URL('../../../book.html', import.meta.url), 'utf8').matchAll(/(?:data-)?name="([a-z][a-z0-9_]*)"/g)].map((m) => m[1])
  const others = ['name', 'email', 'reading', 'company', 'pay_reference', 'viewport', 'description', 'robots']
  assert.deepEqual([...new Set(names)].filter((n) => !others.includes(n) && !(n in ANSWERS)), [])
  assert.equal(noteOf({ kind: 'booking', id: 1, name: 'A', email: 'a@b.co', status: 'new', reading: 'R', answers: { birth_time: '00:05', birth_time_confidence: '4', chart_areas: '1. A; 2. B' } }).join(''),
    '<p><strong>From</strong><br>A<br>a@b.co</p><p><strong>Reading</strong><br>R</p><p><strong>Birth time</strong><br>12:05 am (00:05)</p><p><strong>How sure of the birth time</strong><br>4 out of 10</p><p><strong>Chart areas, most important first</strong><br>1. A<br>2. B</p>')
})
test('a form of nothing but long answers is cut to what a note holds, and says so', async () => {
  await send('intake', { ...BOOKING, ...Object.fromEntries(['question_1', 'question_2', 'question_3', 'questions', 'reason', 'situation', 'anything_else'].map((k) => [k, '<&'.repeat(2000)])) })
  assert.equal(ghl.notes.length, 1); assert.ok(ghl.notes[0].body.length <= 65_000); assert.match(ghl.notes[0].body, /There is more/)
})
test('the public key can use neither of the new functions', async () => {
  for (const role of ['anon', 'authenticated']) for (const sql of ['select public.nyala_crm_waiting()', `select public.nyala_crm_keep('booking', 1, '{}')`, 'select crm from public.nyala_intakes']) {
    await assert.rejects(local.as(role, sql), /permission denied/)
  }
})
